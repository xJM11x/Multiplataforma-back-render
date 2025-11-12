const { Group, Question, Exam, User, ExamAnswers } = require("../models");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const generateToStudent = async ({ language, studentId, teacherId, title, numBySection, examId }) => {
    const sections = Object.keys(numBySection); // ej. { 1: 3, 2: 4, 5: 2 }
    let allQuestions = [];

    for (const section of sections) {
        const num = Number(numBySection[section]);

        // Detectar si esta sección trabaja con "sets" (Listening, Reading, Writing)
        const usesSets = ["1", "5"].includes(section); // 1=Listening, 5=Reading

        if (usesSets) {
            // Agrupar por set y seleccionar sets aleatorios
            const randomSets = await Question.aggregate([
                { $match: { language, section: Number(section) } },
                { $group: { _id: "$set", count: { $sum: 1 } } },
                { $sample: { size: num } }
            ]);

            // Traer todas las preguntas de esos sets
            const selectedSetNames = randomSets.map(s => s._id);
            const setQuestions = await Question.find({
                language,
                section: Number(section),
                set: { $in: selectedSetNames }
            });

            // Si hay más preguntas de las necesarias, recortar
            const limitedQuestions = setQuestions.slice(0, num);

            allQuestions.push(...limitedQuestions);
        } else {
        // Secciones sin "set" (Grammar, Speaking)
        const randomQuestions = await Question.aggregate([
            { $match: { language, section: Number(section) } },
            { $sample: { size: num } }
        ]);
        allQuestions.push(...randomQuestions);
        }
    }

    // Ordenar preguntas por sección
    allQuestions.sort((a, b) => a.section - b.section);

    let exam
    // Crear examen
    const questionIds = allQuestions.map(q => q._id);
    if(!examId){
        exam = await Exam.create({
            title,
            language,
            teacher: teacherId,
            type: "random"
        });
    }    

    // Crear asignación estudiante-examen
    await ExamAnswers.create({
        exam: examId || exam._id,
        questions: questionIds,
        student: studentId
    });

    // Retornar examen completo poblado
    return await Exam.populate(exam, [
        { path: 'questions', model: 'Question' },
        { path: 'student', model: 'User' },
        { path: 'teacher', model: 'User' }
    ]);
};


const generateToGroup = async ({ language, teacherId, groupId, title, numBySection }) => {
    //({ language, teacherId, groupId, title, numBySection })
    const group = await Group.findById(groupId).populate('students');

    if(!group) throw new NotFoundError('Group not found')
    
    const newExam = await Exam.create({
        title,
        language,
        teacher: teacherId,
        type: "random"
    });
        
    const studentsPromises = group.students.map(async student => {
        const exam = await generateToStudent({ language, studentId: student._id, teacherId, title, numBySection, examId: newExam._id });
    
        return exam;
    })

    const exams = await Promise.all(studentsPromises);

    return exams;
}

const createExam = async ({ examData, teacherId }) => { //Data: language, questions?,  title, teacher
    const { questions, ...examInfo } = examData;

    questions.map((q)=> {
        console.log(q);
    })

    const questionsPromises = questions.map(async question => {
        const newQuestion = await Question.create(question);
    
        return newQuestion._id;
    })

    const createdQuestions = await Promise.all(questionsPromises);

    console.log(examData);
    console.log(createdQuestions);

    const exam = await Exam.create({
        ...examInfo,
        questions: createdQuestions,
        teacher: teacherId
    }); 
    console.log(exam)
    return await Exam.populate(exam, [
        { path: 'questions', model: 'Question' },
    ]);
}

const assignExamToStudent = async ({ examData, studentId }) => {
    const student = await User.findById(studentId);
    
    if(!student) throw new NotFoundError('Student not found');
    const { _id, questions, ...newExam } = examData

    const exam = await ExamAnswers.create({
        exam: _id,
        questions: questions,
        student: studentId
    }); 

    return await Exam.populate(exam, [
        { path: 'questions', model: 'Question' },
        { path: 'student', model: 'User' },
        { path: 'teacher', model: 'User' }        
    ]);
}

const assignExamToGroup = async ({ examData, groupId }) => {
    const group = await Group.findById(groupId).populate('students');

    if(!group) throw new NotFoundError('Group not found')
    
    const studentsPromises = group.students.map(async student => {
        const exam = await assignExamToStudent({ examData , studentId: student._id });
    
        return exam;
    })

    const exams = await Promise.all(studentsPromises);

    return exams;
}

const getAll = async () => {
    return await Exam.find().populate('student').populate('teacher');
}

const getById = async (id) => {
    return await Exam.findById(id).populate('questions').populate('teacher');
}

const getAllForTeacher = async ({teacherId}) => {       
    const exams = await Exam.find({teacher:teacherId});    

    return exams;
}

const getAllForStudent = async id => {
    const examFound = await ExamAnswers.find({student: id}).populate('student').populate({
        path: 'exam',        
        populate: {
            path: 'teacher',
        }
    });
    if (!examFound) throw new NotFoundError('Exam not found')

    return examFound;
}

const getByIdForStudent = async id => {
    const examFound = await ExamAnswers.findById(id).populate('student').populate({
        path: 'questions',
        select: 'question answers audio_url section'
    });
    if (!examFound) throw new NotFoundError('Exam not found')

    return await examFound;
}

const finish = async (id, answers) => {
  const exam = await ExamAnswers.findById(id).populate('questions')

  if (!exam) throw new NotFoundError('Exam not found')

  if (exam.isCompleted) throw new BadRequestError('Exam already completed')

  const score = exam.questions.reduce((counter, question, index) => {
    if (question.correct_answer === answers[index]) {
      return counter + 1
    }
    return counter
  }, 0)

  exam.score = score
  exam.isCompleted = true

  return await exam.save()
}

const studentsByExam = async id => {
    const exams = await ExamAnswers.find({exam:id}).populate('student').populate({
        path: "exam",
        select: "title date"
    });

    if(!exams) throw new NotFoundError("Exam not found");

    return exams;
}

const studentsByExamAndGroup = async (examId, groupId) => {
    const group = await Group.findById(groupId);

    if(!group) throw new NotFoundError("Group not found");

    const exams = await ExamAnswers.find({
        exam: examId,
        student: { $in: group.students.map(st => st._id) }
    });
    
    if(!exams) throw new NotFoundError("Exam not found");

    return exams;
}

/*
const modifyExam = async id => {
    const exam = await Exam.findById(id).populate('questions');

    if (!exam) throw new NotFoundError('Exam not found')

}
*/

module.exports = {
  generateToStudent,
  generateToGroup,
  createExam,
  assignExamToStudent,
  assignExamToGroup,
  getAll,
  getById,
  getAllForTeacher,
  getAllForStudent,
  getByIdForStudent,
  finish,
  studentsByExam,
  studentsByExamAndGroup,
}
