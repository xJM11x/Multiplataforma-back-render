const { pickDefined } = require("../shared/pick.dto");

const toSubmitAnswerInputDto = (body = {}) =>
    pickDefined(body, ["attemptId", "questionId", "answerId", "text"]);

module.exports = { toSubmitAnswerInputDto };
