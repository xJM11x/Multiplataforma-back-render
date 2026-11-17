const { pickDefined } = require("../shared/pick.dto");

const toCreateQuestionInputDto = (body = {}) =>
    pickDefined(body, [
        "question",
        "language",
        "type",
        "description",
        "section",
        "options",
        "resourceId"
    ]);

const toUpdateQuestionInputDto = (body = {}) =>
    pickDefined(body, [
        "question",
        "type",
        "description",
        "section",
        "options"
    ]);

module.exports = {
    toCreateQuestionInputDto,
    toUpdateQuestionInputDto
};
