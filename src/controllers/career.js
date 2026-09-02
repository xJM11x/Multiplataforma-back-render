const { careerService } = require("../services");

const add = async (req, res) => {
    const { name } = req.body;
    try {
        const career = await careerService.add(name);  
        res.status(201).json(career);
    }
    catch (error) {
        if(error.code == 23505){
            error.message = "This name is already taken. Please choose another."
        }        
        return res.status(400).json({ status: 400, message: error.message });
    }  
}

const getAll = async (req, res) => {
    
    try{
        const careers = await careerService.getAll();
        res.status(200).json(careers);
    }
    catch (error) {
        return res.status(400).json({ status: 400, message: error.message });
    }
}

const removeCareer = async (req,res) => {
    const { id } = req.params;
    try{
        const career = await careerService.remove(id);
        res.status(200).json(career)
    }catch (error){
        return res.status(400).json({ status: 400, message: error.message });
    }
}

module.exports = {
    add,
    getAll,
    removeCareer
}