const { pickDefined, mapArray } = require("../shared/pick.dto");

const toPendingReviewDto = (review) =>
    pickDefined(review, [
        "attempt_id",
        "student_id",
        "finished_at",
        "student_name",
        "student_last_name",
        "exam_id",
        "exam_title",
        "assignment_type",
        "group_id",
        "group_name",
        "pending_answers",
        "pending_sections"
    ]);

const toAssignedExamDto = (exam) =>
    pickDefined(exam, [
        "group_exam_id",
        "exam_id",
        "exam_title",
        "language",
        "exam_type",
        "assignment_type",
        "group_id",
        "group_name",
        "assigned_user_id",
        "career_id",
        "career_name",
        "available_from",
        "available_until",
        "max_attempts",
        "pending_students"
    ]);

const toExamDataResponseDto = (data) =>
    pickDefined(data, [
        "name",
        "last_name",
        "title",
        "started_at",
        "finished_at"
    ]);

const toLastExamItemDto = (exam) =>
    pickDefined(exam, ["language", "title", "section_scores", "sections"]);

const toExamDataResultDto = (result) => {
    const dto = pickDefined(result, ["success"]);

    if (result && Object.prototype.hasOwnProperty.call(result, "data")) {
        dto.data = toExamDataResponseDto(result.data);
    }

    return dto;
};

const toPendingReviewsResultDto = (result) => ({
    ...pickDefined(result, [
        "success",
        "page",
        "limit",
        "totalItems",
        "totalPages"
    ]),
    data: mapArray(result?.data, toPendingReviewDto)
});

const toAssignedExamsResultDto = (result) => ({
    ...pickDefined(result, [
        "success",
        "page",
        "totalItems",
        "totalPages"
    ]),
    data: mapArray(result?.data, toAssignedExamDto)
});

const toLastExamResponseDto = (result) => ({
    english: result?.english ? toLastExamItemDto(result.english) : result?.english,
    french: result?.french ? toLastExamItemDto(result.french) : result?.french
});

module.exports = {
    toPendingReviewsResultDto,
    toAssignedExamsResultDto,
    toExamDataResponseDto,
    toLastExamItemDto,
    toExamDataResultDto,
    toLastExamResponseDto
};
