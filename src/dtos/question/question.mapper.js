const { pickDefined, mapArray } = require("../shared/pick.dto");

const QUESTION_FIELDS = [
    "id",
    "question_id",
    "description",
    "language",
    "question",
    "section",
    "type",
    "sort_order",
    "points",
    "answer_id",
    "option_id",
    "answer_text",
    "answer_url",
    "score",
    "review_status",
    "reviewed_at",
    "selected_option",
    "selected_option_img",
    "correct_answer"
];

const toQuestionOptionDto = (option) =>
    pickDefined(option, ["option_id", "text", "img_url", "is_correct"]);

const toQuestionResponseDto = (question) => {
    const dto = pickDefined(question, QUESTION_FIELDS);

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
        dto.options = mapArray(question.options, toQuestionOptionDto);
    }

    return dto;
};

const toQuestionListResponseDto = (questions) =>
    mapArray(questions, toQuestionResponseDto);

const toQuestionStatsDto = (row) =>
    pickDefined(row, ["section", "english", "french", "total"]);

const toQuestionStatsListResponseDto = (rows) =>
    mapArray(rows, toQuestionStatsDto);

const toPaginatedQuestionResponseDto = (result) => {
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
        dto.data = toQuestionListResponseDto(result.data);
    }

    return dto;
};

module.exports = {
    toQuestionResponseDto,
    toQuestionListResponseDto,
    toPaginatedQuestionResponseDto,
    toQuestionStatsListResponseDto
};
