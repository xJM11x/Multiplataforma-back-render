const { examsDataRepository } = require("../repositories");

const getLastExam = async (userId) => {
    const exam = await examsDataRepository.getLastExam(userId);
    
    return exam;
}

const getExamDataByAttempt = async (attemptId) => {
    const exam = await examsDataRepository.getExamDataByAttempt(attemptId);

    return exam;
}

const getPendingReviews = async (userId, role, page, itemsPerPage) =>
    examsDataRepository.getPendingReviews(userId, role, page, itemsPerPage);

const getAssignedExams = async (
    userId,
    role,
    itemsPerPage,
    page,
    orderBy,
    groupId,
    search,
    onlyPending
) => examsDataRepository.getAssignedExams(
    userId,
    role,
    itemsPerPage,
    page,
    orderBy,
    groupId,
    search,
    onlyPending
);

module.exports = {
    getLastExam,
    getExamDataByAttempt,
    getPendingReviews,
    getAssignedExams
}