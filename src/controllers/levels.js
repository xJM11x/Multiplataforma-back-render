const { levelsService } = require("../services");

const getAll = async (req, res) => {    
    try {
        const levels = await levelsService.getAll();
        res.json(levels);
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}


const create = async (req, res) => {
    try{
        const { data, type } = req.body;
        const levels = await levelsService.editLevels(type, data);
        res.json(levels);
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}

module.exports = {
    getAll,
    create
}