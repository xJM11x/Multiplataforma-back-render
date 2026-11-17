const { pickDefined } = require("../shared/pick.dto");

const toAnswerResponseDto = (answer) =>
    pickDefined(answer, [
        "id",
        "attempt_id",
        "question_id",
        "option_id",
        "answer_text",
        "answer_url",
        "score",
        "review_status",
        "reviewed_at",
        "reviewed_by",
        "lastQuestion"
    ]);

module.exports = { toAnswerResponseDto };
