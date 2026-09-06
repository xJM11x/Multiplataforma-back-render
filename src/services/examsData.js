const { examsDataRepository } = require("../repositories");

const getLastExam = async (userId) => {
    const exam = await examsDataRepository.getLastExam(userId);
    
    return exam;
}

module.exports = {
    getLastExam
}