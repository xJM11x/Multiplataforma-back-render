const { examsService } = require("../services")

const generateToStudent = async (req,res,next) => {
    const { language, studentId, title, numBySection } = req.body
    const { id: teacherId } = req.user;

    try {
        const exam = await examsService.generateToStudent({ language, studentId, teacherId, title , numBySection});

        return res.status(201).json(exam);
    } 
    catch (error) {
        next(error)
    }
}

const generateToGroup = async (req, res, next) => {
    const { language, title, numBySection } = req.body
  const { _id: teacherId } = req.user
  const { id: groupId } = req.params

  try {
    const exam = await examsService.generateToGroup({ language, teacherId, groupId, title, numBySection });

    return res.status(201).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const createExam = async (req, res, next) => {
    const { examData } = req.body
    const { _id: teacherId } = req.user
  

    try {
        const exam = await examsService.createExam({ examData, teacherId});
        console.log(exam._id)
        return res.status(201).json(exam);
    }
    catch (error) {
        next(error);
    }
} 

const assignExamToStudent = async (req, res, next) => {
    const { examData, studentId } = req.body;


    try {
        const exam = await examsService.assignExamToStudent({ examData, studentId });
        return res.status(201).json(exam);
    }
    catch(error) {
        next(error);
    }
}

const assignExamToGroup = async (req, res, next) => {
    const { examData, groupId } = req.body;

    try {
        const exam = await examsService.assignExamToGroup({ examData, groupId });

        return res.status(200).json(exam);
    }
    catch(error) {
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
    const { _id: teacherId } = req.user
    
    try {
        const exams = await examsService.getAllForTeacher({teacherId});
        return res.status(200).json(exams);
    }
    catch (error){
        next(error);
    }
}

const getAllForStudent = async (req, res, next) => {    
    const { _id: id } = req.user; 
    try {
        const exam = await examsService.getAllForStudent(id);
        return res.status(200).json(exam);
    }
    catch (error){
        next(error);
    }
}

const getByIdForStudent = async (req, res, next) => {
  const { id } = req.params;

  try {
    const exam = await examsService.getByIdForStudent(id);

    return res.status(200).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const finish = async (req, res, next) => {
  const { id } = req.params;
  const { answers } = req.body;

  try {
    const exam = await examsService.finish(id, answers);

    return res.status(200).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const studentsByExam = async (req, res, next) => {
  const { id } = req.params;
  try {
    const exams = await examsService.studentsByExam(id);
    
    return res.status(200).json(exams);
  }
  catch (error) {
    next(error);
  }
}

const studentsByExamAndGroup = async (req, res, next) => {
  const { examId, groupId } = req.body;

  try{
    const exams = await examsService.studentsByExamAndGroup(examId,groupId);
  }
  catch (error) {
    next(error);
  }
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
  studentsByExam,
  studentsByExamAndGroup
}