const { pickDefined, mapArray } = require("../shared/pick.dto");

const toCareerResponseDto = (career) =>
    pickDefined(career, ["id", "name", "is_active"]);

const toCareerListResponseDto = (careers) =>
    mapArray(careers, toCareerResponseDto);

module.exports = {
    toCareerResponseDto,
    toCareerListResponseDto
};
