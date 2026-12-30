const { careerService } = require("../services");
const {
    toCareerResponseDto,
    toCareerListResponseDto
} = require("../dtos/career/career.mapper");

const add = async (req, res, next) => {
    const { name } = req.body;
    try {
        const career = await careerService.add(name, req.institutionId);
        res.status(201).json(toCareerResponseDto(career));
    }
    catch (error) {
        if(error.code == 23505){
            error.message = "This name is already taken. Please choose another."
            return res.status(400).json({ status: 400, message: error.message });
        }        
        next(error)
    }  
}

const getAll = async (req, res, next) => {    
    try{
        const { active } = req.query;

        const careers = await careerService.getAll(active, req.institutionId);
        res.status(200).json(toCareerListResponseDto(careers));
    }
    catch (error) {
        next(error)
    }
}


const updateCareer = async (req, res, next) => {
    const { id } = req.params;
    const { name, is_active } = req.body;

    try {
        const career = await careerService.update(id, { name, is_active }, req.institutionId);
        res.status(200).json(toCareerResponseDto(career));
    } catch (error) {
        next(error);
    }
}

const removeCareer = async (req,res, next) => {
    const { id } = req.params;
    try{
        const career = await careerService.remove(id, req.institutionId);
        res.status(200).json(toCareerResponseDto(career))
    }catch (error){
        next(error)
    }
}

module.exports = {
    add,
    getAll,
    updateCareer,
    removeCareer
}