const { examsDataRepository } = require("../repositories");
const { BadRequestError, ForbiddenError } = require("../utils/errors");

const getLastExam = async (userId, institutionId) => {
    const exam = await examsDataRepository.getLastExam(userId, institutionId);
    
    return exam;
}

const getExamDataByAttempt = async (attemptId, institutionId) => {
    const exam = await examsDataRepository.getExamDataByAttempt(attemptId, institutionId);

    return exam;
}

const getPendingReviews = async (userId, role, institutionId, page, itemsPerPage) =>
    examsDataRepository.getPendingReviews(userId, role, institutionId, page, itemsPerPage);

const getAssignedExams = async (
    userId,
    role,
    itemsPerPage,
    page,
    orderBy,
    groupId,
    search,
    onlyPending,
    institutionId
) => examsDataRepository.getAssignedExams(
    userId,
    role,
    itemsPerPage,
    page,
    orderBy,
    groupId,
    search,
    onlyPending,
    institutionId
);

const getStudentLevels = async (userId, role, { groupId = null, careerId = null } = {}, institutionId) => {
    if (role === "teacher" && careerId !== null) {
        throw new ForbiddenError("Teachers can only filter by their groups");
    }

    if (
        groupId !== null
        && careerId !== null
        && !(await examsDataRepository.isGroupInCareer(groupId, careerId, institutionId))
    ) {
        throw new BadRequestError("The selected group does not belong to the selected career");
    }

    if (
        role === "teacher"
        && groupId !== null
        && !(await examsDataRepository.isTeacherOfGroup(userId, groupId, institutionId))
    ) {
        throw new ForbiddenError("You do not have access to this group");
    }

    return examsDataRepository.getStudentLevels(userId, role, groupId, careerId, institutionId);
};

module.exports = {
    getLastExam,
    getExamDataByAttempt,
    getPendingReviews,
    getAssignedExams,
    getStudentLevels
}