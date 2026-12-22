const { examsService } = require("../services")
const {
  toExamResponseDto,
  toExamAssignmentResponseDto,
  toExamGroupAssignmentListResponseDto,
  toExamListResponseDto,
  toExamStudentsResponseDto,
  toPaginatedExamResponseDto,
  toStudentQuestionsResponseDto
} = require("../dtos/exam/exam.mapper");
const {
  toAttemptResponseDto,
  toAttemptSectionResponseDto
} = require("../dtos/attempt/attempt.mapper");
const { toAnswerResponseDto } = require("../dtos/answer/answer.mapper");
const { toSubmitAnswerInputDto } = require("../dtos/answer/answer.input.dto");
const {
  toCreateExamInputDto,
  toAssignExamInputDto,
  toAssignExamToGroupInputDto,
  toAssignExamToStudentInputDto
} = require("../dtos/exam/exam.input.dto");

const generateToStudent = async (req,res,next) => {
  const { groupExamId } = req.params;
  const { id:studentId } = req.user;
  
  try {
      const exam = await examsService.generateToStudent(studentId, groupExamId, req.institutionId);

      return res.status(201).json(toAttemptResponseDto(exam));
  } 
  catch (error) {      
      next({...error, code: error.code || 500, message: "Error generating exam for student"});  
  }
}

const assignTo = async (req, res, next) => {
  const { examId, id, type, availableUntil } = toAssignExamInputDto(req.body);

  try {
    const exam = await examsService.assignTo(examId, id, availableUntil, type, req.institutionId);

    return res.status(201).json(toExamAssignmentResponseDto(exam));
  } 
  catch (error) {
    next(error);
  }
}


const assignExamToGroup = async (req, res, next) => {
  const { examId, groupId, availableUntil } = toAssignExamToGroupInputDto(req.body);

  const {id} = req.user;

  try {
    const exam = await examsService.assignToGroup(examId, groupId, availableUntil, id, req.institutionId);

    return res.status(201).json(toExamAssignmentResponseDto(exam));
  } 
  catch (error) {
    next(error);
  }
}

const assignToStudent = async (req, res, next) => {
  const { examId, plate, availableUntil } = toAssignExamToStudentInputDto(req.body);
  
  try{
    const exam = await examsService.assignToStudent(examId, plate, availableUntil, req.institutionId);
    
    return res.status(201).json(toExamAssignmentResponseDto(exam));
  }
  catch(error){
    next(error);
  }
}

const createExam = async (req, res, next) => {
    const { sections, title, language } = toCreateExamInputDto(req.body);
    const { id: teacherId } = req.user

    try {
        const exam = await examsService.createExam(sections, title, language, teacherId, req.institutionId);
        return res.status(201).json(toExamResponseDto(exam));
    }
    catch (error) {
        next(error);
    }
} 

const getAll = async (req, res, next) => {
  try {
    const exams = await examsService.getAll(req.institutionId);

    return res.status(200).json(toExamListResponseDto(exams));
  } 
  catch (error) {
    next(error);
  }
}

const getById = async (req, res, next) => {
  const { id } = req.params;

  try {
    const exam = await examsService.getById(id, req.institutionId);

    return res.status(200).json(toExamResponseDto(exam));
  } 
  catch (error) {
    next(error);
  }
}

const updateExam = async (req, res, next) => {
  const { id } = req.params;
  const { title, language, sections } = req.body || {};
  try {
    const exam = await examsService.updateExam(id, req.institutionId, {
      title,
      language,
      sections
    });
    return res.status(200).json(toExamResponseDto(exam));
  } catch (error) {
    next(error);
  }
}

const deactivateExam = async (req, res, next) => {
  try {
    const exam = await examsService.deactivateExam(req.params.id, req.institutionId);
    return res.status(200).json(toExamResponseDto(exam));
  } catch (error) {
    next(error);
  }
}

const getAllForTeacher = async (req, res, next) => {
    const { id: teacherId } = req.user
    
    try {
        const exams = await examsService.getAllForTeacher(teacherId, req.institutionId);
        return res.status(200).json(toExamListResponseDto(exams));
    }
    catch (error){
        next(error);
    }
}

const getAllForStudent = async (req, res, next) => {    
    const { id } = req.user; 
    const { page = 1, itemsPerPage = 10 } = req.query;
    try {
        const exam = await examsService.getAllForStudent(id, page, itemsPerPage, req.institutionId);
        return res.status(200).json(toPaginatedExamResponseDto(exam));
    }
    catch (error){
        next(error);
    }
}

const getCompletedExams = async (req, res, next) => {
    const { id } = req.user;
    try{
        const exams = await examsService.getCompletedExams(id, req.institutionId);
        return res.status(200).json(toExamListResponseDto(exams));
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
    const exam = await examsService.getQuestionsForStudent(studentId, attemptId, itemsPerPage, req.institutionId);

    return res.status(200).json(toStudentQuestionsResponseDto(exam));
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
    const exams = await examsService.studentsByExam(examId, itemsPerPage, page, orderBy, completed, search, req.institutionId);
    
    return res.status(200).json(toExamStudentsResponseDto(exams));
  }
  catch (error) {
    next(error);
  }
}

const getByGroup = async (req,res,next) => {
  const {groupId} = req.params;

  try{
    const exams = await examsService.getByGroup(groupId, req.institutionId);

    return res.status(200).json(toExamGroupAssignmentListResponseDto(exams));
  }
  catch{
    next(error);
  }  
}



const getExamAttempt = async (req, res, next) => {
  const {examId, id: studentId} = req.body;

  try{
    const examAttempt = await examsService.getExamAttempt(examId, studentId);
    
    return res.status(200).json(toAttemptResponseDto(examAttempt));
  }
  catch (error) {
    next(error);
  }  
}

const answerQuestion = async (req, res, next) => {
  const {attemptId, questionId, answerId, text} = toSubmitAnswerInputDto(req.body);
  const { id:studentId } = req.user;


  
  try{
    const examAttempt = await examsService.answerQuestion(studentId, attemptId, questionId, answerId, text, req.file, req.institutionId);

    return res.status(200).json(toAnswerResponseDto(examAttempt));
  }
  catch (error) {
    next(error);
  }  
}

const startSection = async (req, res, next) => {  
  const { attemptId, section } = req.params;
  const { id: studentId } = req.user;  

  try{
    const sectionResponse = await examsService.startSection(attemptId, studentId, section, req.institutionId);
    return res.status(200).json(toAttemptSectionResponseDto(sectionResponse));
  }
  catch (error) {
    next(error);
  }  
}

const qualifyQuestion = async (req, res, next) => {
  const {attemptId, questionId, score} = req.body;   

  try{
    const qualify = await examsService.qualifyQuestion(score, questionId, attemptId, req.institutionId);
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
  updateExam,
  deactivateExam,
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