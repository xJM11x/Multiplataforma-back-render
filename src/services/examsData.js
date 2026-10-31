const { examsDataRepository } = require("../repositories");

const getLastExam = async (userId) => {
    const exam = await examsDataRepository.getLastExam(userId);
    
    return exam;
}

const getExamDataByAttempt = async (attemptId) => {
    const exam = await examsDataRepository.getExamDataByAttempt(attemptId);

    return exam;
}

module.exports = {
    getLastExam,
    getExamDataByAttempt
}