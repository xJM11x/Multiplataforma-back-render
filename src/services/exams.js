const { questionsRepository, examRepository, groupsRepository, usersRepository } = require("../Repositories");
const { NotFoundError, BadRequestError } = require("../utils/errors");

/**
 * 
 * sections: { 1: 3, 2: 4, 5: 2 }
 * title: "Example"
 * teacher_id
 * language
 * @returns exam
 */
const createExam = async ( sections, title, language, teacherId, timeLimit ) => {    
    
    const teacher = await usersRepository.getById(teacherId);

    if(!teacher){
        throw new NotFoundError("Teacher not found!");
    }

    if(!sections || !title || !language || !timeLimit){
        throw new BadRequestError("Not enought data!");
    }

    const exam = examRepository.createExam(sections, title, language, teacherId, timeLimit);

    return exam;
}          

const generateToStudent = async ( studentId, groupExamId ) => {

    const exam = await examRepository.searchExamByStudentAndExam(studentId, groupExamId);
    
    if(!exam){
        throw new NotFoundError("Exam not found!");
    }
    
    let examAttempt = await examRepository.getExamAttemptForStudent(groupExamId, studentId);          
    
    if(examAttempt) {
        if(examAttempt.is_completed){
            return examAttempt;
        }

        const haveQuestions = await examRepository.checkQuestionsByAttemptId(examAttempt.id);
        if(haveQuestions && haveQuestions !== 0){
            return examAttempt;
        }        
    }
    else{        
        examAttempt = await examRepository.createAttempt(groupExamId, studentId, exam.time_limit);
    }
    
    if(!examAttempt){
        throw new BadRequestError("Internal server error");
    }   

    const sections = Object.keys(exam.sections); // ej. { 1: 3, 2: 4, 5: 2 } //1: Listening, 2: Grammar, 3:Writing, 4: speaking, 5:Reading El 3 no se que es            

    let questions = [];
    let res;
    for (const section of sections) {
        const limit = Number(exam.sections[section]); 

        // Detectar si esta sección trabaja con "sets" (Listening, Reading)
        const usesSets = ["1", "5"].includes(section); // 1=Listening, 5=Reading
        
        if(usesSets){
            res = await questionsRepository.getQuestionsBySectionAndSet(section, exam.language, limit); 
        }
        else{
            res = await questionsRepository.getQuestionsBySection(section, exam.language, limit);
        }                
        questions.push(...res);
    }
    
    let sortOrder = 0;

    const placeholders = [];
    const values = [];

    if(questions.length <= 0){
        throw new BadRequestError("Not enough questions");
    }

    for (const question of questions) {
        sortOrder = sortOrder + 1;
        placeholders.push(`($1, $2, $${values.length+3}, $${values.length+4})`);

        values.push(question.id, sortOrder);
    }    

    const newQuestions = await questionsRepository.addQuestionToStudentExam(exam.id, examAttempt.id, placeholders, values);
    
    if (!newQuestions){
        throw new BadRequestError("Internal server error");
    }

    return examAttempt;    
};


const assignToGroup = async ( examId, groupId, availableUntil ) => {           
    const group = await groupsRepository.getById(groupId);    

    if(!group) throw new NotFoundError('Group not found');
    
    const exam = await examRepository.getExamById(examId);

    if(!exam) throw new NotFoundError('Exam not found');

    const result = await examRepository.assignToGroup(examId, groupId, availableUntil);                

    return result;
}

const assignToStudent = async ( examId, studentId, availableUntil ) => {
    const exam = await examRepository.getExamById(examId);
    
    if(!exam) throw new NotFoundError('Exam not found');

    const student = await usersRepository.getById(studentId);

    if(!student) throw new NotFoundError('Exam not found');

    const result = await examRepository.assignToStudent(examId, studentId, availableUntil);

    return result;
}

const getAll = async () => {
    return await examRepository.getAll();
}

const getById = async (id) => {
    return await examRepository.getExamById(id);
}

const getAllForTeacher = async (teacherId) => {       
    const exams = await examRepository.getAllForTeacher(teacherId);  

    return exams;
}

const getAllForStudent = async id => {    
    const exams = await examRepository.getAllForStudent(id);

    return exams;
}

const getCompletedExams = async id => {
    const exams = await examRepository.getCompletedExams(id);
    
    return exams;
}

const getByGroup = async  (groupId) => {
    const exams = await examRepository.getByGroup(groupId);

    return exams;
}

const getQuestionsForStudent = async (studentId, attemptId, itemsPerPage, page, lastAnswered) => {
    const examAttempt = await examRepository.getExamAttempt(attemptId, studentId);

    if(!examAttempt) throw new NotFoundError("ExamAttempt not found");

    let lastQuestion = 0;    
    if(lastAnswered && examAttempt.last_answered && examAttempt.last_answered > 0){
        lastQuestion = examAttempt.last_answered;
    }    

    const questions = await examRepository.getQuestionsForStudent(attemptId, itemsPerPage, page, lastQuestion);
    const data = {
        ...questions,
        finishLimit: examAttempt?.finish_limit
    }

    return data;
}

const answerQuestion = async (studentId, attemptId, questionId, answerId, text) => {            
    const examAttempt = await examRepository.getExamAttempt(attemptId, studentId);

    console.log(examAttempt);

    if(!examAttempt) throw new NotFoundError("ExamAttempt not found");

    // Donde se asigno el examen (tiempo limite)
    const examGroup = await examRepository.getExamGroup(examAttempt?.group_exam_id);    
    
    const now = new Date();    

    const finishLimit = new Date(examAttempt?.finish_limit);

    console.log(examGroup.available_until);

    if(examGroup?.available_until){
        console.log(now);
        let availableUntil = new Date(examGroup.available_until);
        if ( now >= availableUntil ) {
            answer = await finish(examAttempt);
            throw new BadRequestError("Time´s up");
        }   
    }    

    if (now >= finishLimit) {
        answer = await finish(examAttempt);
        throw new BadRequestError("Time´s up");
    }
        
    let answer;

    if(examAttempt.last_answered + 1 == examAttempt.totalQuestions){
        answer = await finish(examAttempt);
    }
    else{
        answer = await examRepository.answerQuestion(attemptId, questionId, answerId, text);
    }

    const question = await examRepository.getExamQuestion(attemptId,questionId);

    if(question.sort_order){
        await examRepository.updateLastAnswered(question.sort_order, attemptId);
    }

    return answer;
}

const finish = async (attempt) => {        
    if (!attempt) throw new NotFoundError('Student exam not found');

    if (attempt?.is_completed) throw new BadRequestError('Exam already completed');

    const score = await examRepository.qualifyExam(attempt.id);
    
    /* 
    RESULTADO DE SCORE
    [
        {
            "section": 1,
            "score_per_section": "0"
        },
        {
            "section": 2,
            "score_per_section": "0"
        }
    ]
    */    
    
    const result = await examRepository.updateAttempt(score, attempt?.id, attempt?.totalQuestions);    
    
    return await {finished: true};
}

const studentsByExam = async (examId, itemsPerPage, page, orderBy, completed, search ) => {
    const students = await examRepository.getStudentsByExam(examId, itemsPerPage, page, orderBy, completed, search);    

    return students;
}

const studentsByExamAndGroup = async (examId, groupId, itemsPerPage, page, orderBy) => {
    const group = await groupsRepository.getById(groupId);

    if(!group) throw new NotFoundError("Group not found");

    const students = await examRepository.getStudentsByExam(examId, groupId, itemsPerPage, page, orderBy);    

    return students;
}

const getExamAttempt = async (examId, studentId) => {
    const exam = await examRepository.getExamById(examId);

    if(!exam) throw new NotFoundError("Exam not found");

    const examAttempt = await examRepository.getExamAttempt(examId, studentId);

    if(!examAttempt) throw new NotFoundError("ExamAttempt not found");

    return examAttempt;    
}

const checkExpiredAttempts = async () => {

    const attempts = await examRepository.getExpiredAttempts();    

    for (const attempt of attempts) {
        console.log(`Attempt ${attempt.id} expiró`);
        await finish(attempt);
    }
};

module.exports = {
  generateToStudent,
  assignToGroup,
  assignToStudent,
  createExam,
  getAll,
  getById,
  getAllForTeacher,
  getAllForStudent,
  getExamAttempt,
  getQuestionsForStudent,
  finish,
  answerQuestion,
  studentsByExam,
  studentsByExamAndGroup,
  getByGroup,
  getCompletedExams,
  checkExpiredAttempts
}
