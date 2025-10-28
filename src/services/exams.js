const { Group, Question, Exam, User, ExamAnswers } = require("../models");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const generateToStudent = async ({ language, studentId, teacherId, title, numQuestions }) => { //Random exam
    let section = "1"; 
    /*
    if(language == "fr"){
        section = '1';
    }
    else{
        section = '2';
    }    */
    const num = Number(numQuestions);

    const questions = await Question.aggregate([
        { $match: { language, section } },
        { $sample: { size: num } },
        { $sort: { section: 1, level: 1 } },
    ]).exec()

    const questionIds = questions.map(q => q._id)

    const exam = await Exam.create({
        title,
        language,
        teacher: teacherId,
        type: "random"
    })

    const examStudent = await ExamAnswers.create({
        exam: exam._id,
        questions: questionIds,
        student: studentId
    }); 

    return await Exam.populate(exam, [
        { path: 'questions', model: 'Question' },
        { path: 'student', model: 'User' },
        { path: 'teacher', model: 'User' }
    ])
}

const generateToGroup = async ({ language, teacherId, groupId, title }) => {
    const group = await Group.findById(groupId).populate('students');

    if(!group) throw new NotFoundError('Group not found')
    
    const studentsPromises = group.students.map(async student => {
        const exam = await generateToStudent({ language, studentId: student._id, teacherId, title });
    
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
        select: 'question answers'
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
