const { levelsRepository } = require("../repositories");
const { BadRequestError } = require("../utils/errors");

const getAll = async () => {
    return await levelsRepository.getAll();
}

const editLevels = async (type, levelsData) => {
    if (!['fr', 'en'].includes(type)) {
        throw new BadRequestError("Invalid language type.");
    }

    if (levelsData?.some(level => !level.level || !level.min_percentage || !level.max_percentage || !level.sort_order)) {
        throw new BadRequestError("Invalid level data. All fields are required.");
    }

    return await levelsRepository.editLevels(type, levelsData);
}

module.exports = {
    getAll,
    editLevels
}