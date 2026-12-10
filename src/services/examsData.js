const { examsDataRepository } = require("../repositories");
const { BadRequestError, ForbiddenError } = require("../utils/errors");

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

const getStudentLevels = async (userId, role, { groupId = null, careerId = null } = {}) => {
    if (role === "teacher" && careerId !== null) {
        throw new ForbiddenError("Teachers can only filter by their groups");
    }

    if (
        groupId !== null
        && careerId !== null
        && !(await examsDataRepository.isGroupInCareer(groupId, careerId))
    ) {
        throw new BadRequestError("The selected group does not belong to the selected career");
    }

    if (
        role === "teacher"
        && groupId !== null
        && !(await examsDataRepository.isTeacherOfGroup(userId, groupId))
    ) {
        throw new ForbiddenError("You do not have access to this group");
    }

    return examsDataRepository.getStudentLevels(userId, role, groupId, careerId);
};

module.exports = {
    getLastExam,
    getExamDataByAttempt,
    getPendingReviews,
    getAssignedExams,
    getStudentLevels
}