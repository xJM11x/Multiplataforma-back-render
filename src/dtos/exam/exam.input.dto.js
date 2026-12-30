const { pickDefined } = require("../shared/pick.dto");

const toCreateExamInputDto = (body = {}) =>
    pickDefined(body, ["sections", "title", "language"]);

const toAssignExamInputDto = (body = {}) =>
    pickDefined(body, ["examId", "id", "type", "availableUntil"]);

const toAssignExamToGroupInputDto = (body = {}) =>
    pickDefined(body, ["examId", "groupId", "availableUntil"]);

const toAssignExamToStudentInputDto = (body = {}) =>
    pickDefined(body, ["examId", "plate", "availableUntil"]);

module.exports = {
    toCreateExamInputDto,
    toAssignExamInputDto,
    toAssignExamToGroupInputDto,
    toAssignExamToStudentInputDto
};
