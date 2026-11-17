const { levelsService } = require("../services");
const {
    toLevelListResponseDto,
    toLevelsByLanguageResponseDto
} = require("../dtos/level/level.mapper");

const getAll = async (req, res, next) => {
    try {
        const levels = await levelsService.getAll();
        res.json(toLevelsByLanguageResponseDto(levels));
    }
    catch(error) {
        next(error)        
    }
}


const create = async (req, res, next) => {
    try{
        const { data, type } = req.body;
        const levels = await levelsService.editLevels(type, data);
        res.json(toLevelListResponseDto(levels));
    }
    catch(error) {
        next(error)
    }
}

module.exports = {
    getAll,
    create
}