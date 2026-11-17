const { pickDefined } = require("../shared/pick.dto");

const toAttemptResponseDto = (attempt) =>
    pickDefined(attempt, [
        "id",
        "group_exam_id",
        "student_id",
        "started_at",
        "finished_at",
        "score",
        "is_completed",
        "last_answered",
        "section_scores",
        "section_levels",
        "totalQuestions",
        "finish_limit"
    ]);

const toAttemptSectionResponseDto = (section) =>
    pickDefined(section, [
        "id",
        "attempt_id",
        "section",
        "time_limit",
        "started_at",
        "finish_limit",
        "is_completed",
        "total_questions",
        "totalQuestions",
        "score"
    ]);

module.exports = {
    toAttemptResponseDto,
    toAttemptSectionResponseDto
};
