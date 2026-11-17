const { pickDefined, mapArray } = require("../shared/pick.dto");

const toLevelResponseDto = (level) =>
    pickDefined(level, [
        "id",
        "level",
        "language",
        "min_percentage",
        "max_percentage",
        "sort_order"
    ]);

const toLevelListResponseDto = (levels) =>
    mapArray(levels, toLevelResponseDto);

const toLevelsByLanguageResponseDto = (levels) => ({
    french: toLevelListResponseDto(levels?.french),
    english: toLevelListResponseDto(levels?.english)
});

module.exports = {
    toLevelResponseDto,
    toLevelListResponseDto,
    toLevelsByLanguageResponseDto
};
