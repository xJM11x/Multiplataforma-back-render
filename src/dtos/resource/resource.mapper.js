const { pickDefined, mapArray } = require("../shared/pick.dto");

const RESOURCE_FIELDS = [
    "id",
    "type",
    "url",
    "reading_text",
    "section",
    "title",
    "language",
    "total_questions"
];

const toResourceResponseDto = (resource) =>
    pickDefined(resource, RESOURCE_FIELDS);

const toResourceListResponseDto = (resources) =>
    mapArray(resources, toResourceResponseDto);

const toResourceListResultDto = (result) => ({
    ...pickDefined(result, ["totalItems"]),
    data: toResourceListResponseDto(result?.data)
});

const toResourceMutationResponseDto = (result) =>
    pickDefined(result, ["url", "status"]);

const toAudioListenResponseDto = (result) =>
    pickDefined(result, ["canPlay", "plays"]);

module.exports = {
    toResourceResponseDto,
    toResourceListResponseDto,
    toResourceListResultDto,
    toResourceMutationResponseDto,
    toAudioListenResponseDto
};
