import { usersService } from "../services/index.js"


const create = async (req,res) => {
    
    const { plate, name, email, password, passwordConfirmation, lastName, role } = req.body

    if(password !== passwordConfirmation){
        return res.status(400).json({ status:400, message: "Passwords do not match"})
    }
    if(!plate || !name || !email || !password || !lastName || !role){
        return res.status(400).json({ status:400, message: "All fields are required"})
    }
    
    try{    
        const user = await usersService.create({ plate, name, email, password, lastName, role })
        
        return res.status(201).json(user)
    }
    catch(error){
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const getAllStudents = async (req, res) => {
    try{
        const students = await usersService.getAllWithRole('student')
        res.json(students)
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }

}

const getAllTeachers = async (req, res) => {
    try {
        const teachers  = await usersService.getAllWithRole('teacher')
        res.json(teachers)
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }

}

const getAllAdmins = async (req, res) => {
    try {
        const admins = await usersService.getAllWithRole('admin')
        res.json(admins)
    } 
    catch(error) {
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
        res.json(user)
    }
    catch(error ){
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const updateUser = async (req, res) => {
    const { id } = req.params

    const { name, email, password, lastName, role , enLevel , frLevel } = req.body
    try {
        const user = await usersService.update(id, { name, email, password, lastName, role , enLevel , frLevel })
        if (!user) {
            return res.status(404).json({ status: 404, message: "User not found" })
        }
        res.json(user)
    }
    catch (error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}

export default {
    create,
    getAllStudents,
    getAllTeachers,
    getAllAdmins,
    getById,
    disableUser,
    updateUser
}