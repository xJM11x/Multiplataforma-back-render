const { questionsRepository } = require("../Repositories");
const { examsService } = require("../services")

const generateToStudent = async (req,res,next) => {
  const { groupExamId } = req.params;
  const { id:studentId } = req.user;
  
  try {
      const exam = await examsService.generateToStudent( studentId, groupExamId);

      return res.status(201).json(exam);
  } 
  catch (error) {      
      next({...error, code: error.code || 500, message: "Error generating exam for student"});  
  }
}

const assignTo = async (req, res, next) => {
  const { examId, id, type, availableUntil } = req.body    

  try {
    const exam = await examsService.assignTo(examId, id, availableUntil, type);

    return res.status(201).json(exam);
  } 
  catch (error) {
    next(error);
  }
}


const assignExamToGroup = async (req, res, next) => {
  const { examId, groupId, availableUntil } = req.body    

  const {id} = req.user;

  try {
    const exam = await examsService.assignToGroup(examId, groupId, availableUntil, id);

    return res.status(201).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const assignToStudent = async (req, res, next) => {
  const { examId, plate, availableUntil } = req.body;
  
  try{
    const exam = await examsService.assignToStudent(examId,  plate, availableUntil);
    
    return res.status(201).json(exam);
  }
  catch(error){
    next(error);
  }
}

const createExam = async (req, res, next) => {
    const { sections, title, language } = req.body
    const { id: teacherId } = req.user

    try {
        const exam = await examsService.createExam( sections, title, language, teacherId);
        return res.status(201).json(exam);
    }
    catch (error) {
        next(error);
    }
} 

const getAll = async (req, res, next) => {
  try {
    const exams = await examsService.getAll();

    return res.status(200).json(exams);
  } 
  catch (error) {
    next(error);
  }
}

const getById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const exam = await examsService.getById(id);

    return res.status(200).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const getAllForTeacher = async (req, res, next) => {
    const { id: teacherId } = req.user
    
    try {
        const exams = await examsService.getAllForTeacher(teacherId);
        return res.status(200).json(exams);
    }
    catch (error){
        next(error);
    }
}

const getAllForStudent = async (req, res, next) => {    
    const { id } = req.user; 
    const { page = 1, itemsPerPage = 10 } = req.query;
    try {
        console.log(page, itemsPerPage);
        const exam = await examsService.getAllForStudent(id, page, itemsPerPage);
        return res.status(200).json(exam);
    }
    catch (error){
        next(error);
    }
}

const getCompletedExams = async (req, res, next) => {
    const { id } = req.user;
    try{
        const exams = await examsService.getCompletedExams(id);
        return res.status(200).json(exams);
    }
    catch(error){
        next(error);
    }
}


const getQuestionsForStudent = async (req, res, next) => {
  const {        
      itemsPerPage = 10,
  } = req.query;
  const { attemptId } = req.params;
  const { id:studentId } = req.user;
  
  try {
    const exam = await examsService.getQuestionsForStudent(studentId, attemptId, itemsPerPage);

    return res.status(200).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const finish = async (req, res, next) => {  
  const { attemptId } = req.params;

  try {
    const exam = await examsService.finish(attemptId);

    return res.status(200).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const studentsByExam = async (req, res, next) => {
  const {        
      itemsPerPage = 10,
      page = 1,
      orderBy = "last_name"
  } = req.query;

  const { completed, search } = req.body || {};    

  const { id:examId } = req.params;
  try {
    const exams = await examsService.studentsByExam( examId, itemsPerPage, page, orderBy, completed, search );
    
    return res.status(200).json(exams);
  }
  catch (error) {
    next(error);
  }
}

const getByGroup = async (req,res,next) => {
  const {groupId} = req.params;

  try{
    const exams = await examsService.getByGroup(groupId);

    return res.status(200).json(exams);
  }
  catch{
    next(error);
  }  
}



const getExamAttempt = async (req, res, next) => {
  const {examId, id: studentId} = req.body;

  try{
    const examAttempt = await examsService.getExamAttempt(examId, studentId);
    
    return res.status(200).json(examAttempt);
  }
  catch (error) {
    next(error);
  }  
}

const answerQuestion = async (req, res, next) => {
  const {attemptId, questionId, answerId, text} = req.body;
  const { id:studentId } = req.user;


  
  try{
    const examAttempt = await examsService.answerQuestion( studentId, attemptId, questionId, answerId, text, req.file);      

    return res.status(200).json(examAttempt);
  }
  catch (error) {
    next(error);
  }  
}

const startSection = async (req, res, next) => {  
  const { attemptId, section } = req.params;
  const { id: studentId } = req.user;  

  try{
    const sectionResponse = await examsService.startSection(attemptId,studentId,section);
    return res.status(200).json(sectionResponse);
  }
  catch (error) {
    next(error);
  }  
}

const qualifyQuestion = async (req, res, next) => {
  const {attemptId, questionId, score} = req.body;   

  try{
    const qualify = await examsService.qualifyQuestion(score, questionId, attemptId);
    if(!qualify){
      return res.status(400).json({success: false, message: "No qualified."})
    }
    else{
      return res.status(200).json({success: true});
    }    
  }
  catch(error){
    next(error);
  }
}



module.exports = {
  generateToStudent,  
  createExam,
  assignExamToGroup,
  assignToStudent,
  assignTo,
  getAll,
  getById,
  getAllForTeacher,
  getAllForStudent,
  getQuestionsForStudent,
  finish,
  studentsByExam,  
  getExamAttempt,
  answerQuestion,
  getByGroup,
  getCompletedExams,
  startSection,
  qualifyQuestion
}