const { Group, Question, Exam, User } = require("../models");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const generateToStudent = async ({ language, studentId, teacherId }) => { //Random exam
    let section; 
    if(language == "fr"){
        section = '1';
    }
    else{
        section = '2';
    }    

    const questions = await Question.aggregate([
        { $match: { language, section } },
        { $sample: { size: 10 } },
        { $sort: { section: 1, level: 1 } },
    ]).exec()

    const exam = await Exam.create({
        language,
        questions,
        student: studentId,
        teacher: teacherId,
    })

    return await Exam.populate(exam, [
        { path: 'questions', model: 'Question' },
        { path: 'student', model: 'User' },
        { path: 'teacher', model: 'User' }
    ])
}

const generateToGroup = async ({ language, teacherId, groupId }) => {
    const group = await Group.findById(groupId).populate('students');

    if(!group) throw new NotFoundError('Group not found')
    
    const studentsPromises = group.students.map(async student => {
        const exam = await generateToStudent({ language, studentId: student._id, teacherId });
    
        return exam;
    })

    const exams = await Promise.all(studentsPromises);

    return exams;
}

const createExam = async ({ examData, teacherId }) => { //Data: language, questions?,  name, teacher
    const { questions, ...examInfo } = examData;
    console.log("ASHDASHDOHASIOHDASIO")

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
    return await Exam.populate(exam, [
        { path: 'questions', model: 'Question' },
    ]);
}

const assignExamToStudent = async ({ examData, studentId }) => {
    const student = await User.findById(studentId);
    
    if(!student) throw new NotFoundError('Student not found');
    const { _id, title, ...newExam } = examData

    const exam = await Exam.create({
        ...newExam,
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
    return await Exam.findById(id).populate('questions').populate('student').populate('teacher');
}

const getAllForTeacher = async ({teacherId}) => {       
    const exams = await Exam.find({teacher:teacherId});    

    const examsWithTitle = await exams.filter((exam) => exam.title)

    return examsWithTitle
}

const getAllForStudent = async id => {
    return await Exam.find({student: id}).populate('student').populate('teacher');
}

const getByIdForStudent = async id => {
  return await Exam.findById(id).populate('questions').populate('student').populate('teacher')
}

const finish = async (id, answers) => {
  const exam = await Exam.findById(id).populate('questions')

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
}
