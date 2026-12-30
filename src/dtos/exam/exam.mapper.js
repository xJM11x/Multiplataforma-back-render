const { pickDefined, mapArray } = require("../shared/pick.dto");

const EXAM_FIELDS = [
    "id",
    "title",
    "language",
    "type",
    "teacher_id",
    "sections",
    "is_active",
    "created_at",
    "updated_at"
];

const EXAM_ASSIGNMENT_FIELDS = [
    "id",
    "exam_id",
    "group_id",
    "user_id",
    "career_id",
    "available_from",
    "available_until",
    "max_attempts",
    "assignment_type"
];

const STUDENT_EXAM_FIELDS = [
    ...EXAM_FIELDS,
    "group_exam_id",
    "group_name",
    "attempt_id",
    "score",
    "is_completed",
    "last_answered",
    "teacher_name"
];

const toExamResponseDto = (exam) => pickDefined(exam, EXAM_FIELDS);

const toExamAssignmentResponseDto = (assignment) =>
    pickDefined(assignment, EXAM_ASSIGNMENT_FIELDS);

const toExamGroupAssignmentResponseDto = (assignment) =>
    pickDefined(assignment, [...EXAM_FIELDS, ...EXAM_ASSIGNMENT_FIELDS]);

const toExamGroupAssignmentListResponseDto = (assignments) =>
    mapArray(assignments, toExamGroupAssignmentResponseDto);

const toStudentExamListItemDto = (exam) =>
    pickDefined(exam, STUDENT_EXAM_FIELDS);

const toExamListResponseDto = (exams) =>
    mapArray(exams, toExamResponseDto);

const toExamStudentDto = (student) =>
    pickDefined(student, [
        "id",
        "name",
        "last_name",
        "plate",
        "exam_id",
        "exam_title",
        "attempt_id",
        "score",
        "is_completed",
        "section_scores",
        "pending_answers",
        "pending_sections",
        "pending_review"
    ]);

const toPaginatedExamResponseDto = (result) => {
    if (!result || typeof result !== "object") {
        return result;
    }

    const dto = pickDefined(result, [
        "success",
        "page",
        "itemsPerPage",
        "limit",
        "totalItems",
        "totalPages",
        "hasNextPage",
        "hasPreviousPage"
    ]);

    if (Object.prototype.hasOwnProperty.call(result, "data")) {
        dto.data = mapArray(result.data, toStudentExamListItemDto);
    }

    return dto;
};

const toExamStudentsResponseDto = (result) => {
    if (!result || typeof result !== "object") {
        return result;
    }

    const dto = pickDefined(result, [
        "success",
        "page",
        "itemsPerPage",
        "limit",
        "totalItems",
        "totalPages",
        "hasNextPage",
        "hasPreviousPage"
    ]);

    if (Object.prototype.hasOwnProperty.call(result, "data")) {
        dto.data = mapArray(result.data, toExamStudentDto);
    }

    return dto;
};

const toStudentQuestionDto = (question) => {
    const dto = pickDefined(question, [
        "exam_id",
        "attempt_id",
        "question_id",
        "sort_order",
        "points",
        "question",
        "language",
        "section",
        "type"
    ]);

    if (Object.prototype.hasOwnProperty.call(question, "resource")) {
        dto.resource = pickDefined(question.resource, [
            "id",
            "title",
            "url",
            "type",
            "reading"
        ]);
    }

    if (Object.prototype.hasOwnProperty.call(question, "options")) {
        dto.options = mapArray(question.options, (option) =>
            pickDefined(option, ["option_id", "img_url", "text"])
        );
    }

    return dto;
};

const toStudentQuestionsResponseDto = (result) => {
    if (!result || typeof result !== "object") {
        return result;
    }

    const dto = pickDefined(result, [
        "success",
        "page",
        "itemsPerPage",
        "limit",
        "totalItems",
        "totalPages",
        "hasNextPage",
        "hasPreviousPage"
    ]);

    if (Array.isArray(result?.data)) {
        dto.data = result.data.map(toStudentQuestionDto);
    }

    if (result && Object.prototype.hasOwnProperty.call(result, "finishLimit")) {
        dto.finishLimit = result.finishLimit;
    }

    return dto;
};

module.exports = {
    toExamResponseDto,
    toExamAssignmentResponseDto,
    toExamGroupAssignmentResponseDto,
    toExamGroupAssignmentListResponseDto,
    toStudentExamListItemDto,
    toExamListResponseDto,
    toExamStudentsResponseDto,
    toPaginatedExamResponseDto,
    toStudentQuestionsResponseDto
};
