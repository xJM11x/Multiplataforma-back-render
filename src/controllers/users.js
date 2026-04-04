const { usersService } = require('../services')


const create = async (req,res) => {
    
    const { plate, name, email, password, passwordConfirmation, lastName, role } = req.body;

    if (password !== passwordConfirmation){
        return res.status(400).json({ status:400, message: "Passwords do not match"})
    }
    if (!plate || !name || !email || !password || !lastName){
        return res.status(400).json({ status:400, message: "All fields are required"})
    }
    
    try {    
        const credentials = await usersService.create({ plate, name, email, password, lastName, role });
        
        const { password:_, ...formattedCredentials } = credentials.user;

        return res.cookie('accessToken',credentials.accessToken, {
            httpOnly: true, //The cookie can only be accesed in the server
            // sameSite: 'strict' //Only can access in the domain
        }).status(201).json(formattedCredentials);
    }
    catch (error){
        return res.status(400).json({ status: 400, message: error.message })
    }
}

/**
 * Endpoint para obtener usuarios paginados
 * 
 * Query params:
 * ?page=1
 * ?itemsPerPage=10
 * ?orderBy=+lastname
 */
const getAllStudents = async (req, res) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+lastname"
    } = req.query;
    try {
        const students = await usersService.getAllWithRole('student', itemsPerPage, page, orderBy)        
        res.json(students);
    }
    catch (error) {
        return res.status(400).json({ status: 400, message: error.message })
    }

}

/**
 * Endpoint para obtener usuarios paginados
 * 
 * Query params:
 * ?page=1
 * ?itemsPerPage=10
 * ?orderBy=+lastname
 */
const getAllTeachers = async (req, res) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+lastname"
    } = req.query;

    try {
        const teachers  = await usersService.getAllWithRole('teacher', itemsPerPage, page, orderBy)
        res.json(teachers)
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }

}

/**
 * Endpoint para obtener usuarios paginados
 * 
 * Query params:
 * ?role=admin
 * ?page=1
 * ?itemsPerPage=10
 * ?orderBy=+lastname
 */
const getAllAdmins = async (req, res) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+lastname"
    } = req.query;    
    
    try {
        const admins = await usersService.getAllWithRole('admin', itemsPerPage, page, orderBy)
        res.json(admins)
    } 
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const getByPlate = async (req,res) => {
    const { plate } = req.params

    try{
        const user = await usersService.getByPlate(plate);
        if(!user){
            return res.status(404).json({status:404, message: "User not found"});
        }
        res.json(user);
    }
    catch(error){
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const getById = async (req, res) => {
    const { id } = req.params
    try{
        const user = await usersService.getById(id)
        if (!user){
            return res.status(404).json({status: 404, message: "User not found"})
        }
        res.json(user)
    }
    catch(error){
        return res.status(400).json({ status: 400, message: error.message })
    }

}

const disableUser = async (req, res) => {
    const { id } = req.params
    try {
        const user = await usersService.disableUser(id)
        if (!user){
            return res.status(404).json({status: 404, message: "User not found"})
        }
        res.json({message: "User disabled" ,user: user.name})
    }
    catch(error ){
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const updateUser = async (req, res) => {
    const { id } = req.params

    const { name, email, lastName, enLevel , frLevel } = req.body
    try {
        const user = await usersService.update(id, { name, email, last_name: lastName , en_level: enLevel , fr_level: frLevel })
        if (!user) {
            return res.status(404).json({ status: 404, message: "User not found" })
        }
        res.json({message: "Change was successfully", user: user.name})
    }
    catch (error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}

module.exports = {
    create,
    getAllStudents,
    getAllTeachers,
    getAllAdmins,
    getById,
    getByPlate,
    disableUser,
    updateUser
}