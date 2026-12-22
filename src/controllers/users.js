const { usersService } = require('../services')
const { toCreateUserInputDto, toUpdateUserInputDto } = require("../dtos/user/user.input.dto");
const { toUserResponseDto, toUserListResponseDto } = require("../dtos/user/user.mapper");
const { authCookieOptions } = require("../config");

const createInstitutionMember = async (req, res, next) => {
    const { plate, name, email, password, lastName, role, careerId } = req.body;

    try {
        const user = await usersService.createInstitutionMember({
            plate,
            name,
            email,
            password,
            lastName,
            role,
            careerId: careerId || null
        }, req.institutionId);
        res.status(201).json(toUserResponseDto(user));
    } catch (error) {
        next(error);
    }
};

const addInstitutionMembership = async (req, res, next) => {
    const { userId, role, careerId } = req.body;
    try {
        const membership = await usersService.addInstitutionMembership(
            userId,
            { role, careerId: careerId || null },
            req.institutionId
        );
        res.status(200).json(membership);
    } catch (error) {
        next(error);
    }
};

const create = async (req,res,next) => {
    
    const { passwordConfirmation } = req.body;
    const { plate, name, email, password, lastName } = toCreateUserInputDto(req.body);

    if (password !== passwordConfirmation){
        return res.status(400).json({ status:400, message: "Passwords do not match"})
    }
    if (!plate || !name || !email || !password || !lastName){
        return res.status(400).json({ status:400, message: "All fields are required"})
    }
    
    try {    
        const credentials = await usersService.create({ plate, name, email, password, lastName, role: "student" });
        
        const formattedCredentials = toUserResponseDto(credentials.user);

        return res.cookie('accessToken', credentials.accessToken, authCookieOptions)
            .status(201)
            .json(formattedCredentials);
    }
    catch (error){
        next(error)        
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
const getAllStudents = async (req, res, next) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+lastname"
    } = req.query;
    
    const { status, groupId, teacherId: requestedTeacherId, search} = req.body || {};
    const teacherId = req.institutionRole === "teacher"
        ? req.user.id
        : requestedTeacherId;
    try {
        const students = await usersService.getAllStudents(itemsPerPage, page, orderBy, status, groupId, teacherId, search, req.institutionId);
        res.json(toUserListResponseDto(students));
    }
    catch (error) {
        next(error)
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
const getAllTeachers = async (req, res, next) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "lastname"
    } = req.query;

    const { status, groupId, search} = req.body || {};    

    try {
        const teachers = await usersService.getAllTeachers(itemsPerPage, page, orderBy, status, groupId, search, req.institutionId);
        res.json(toUserListResponseDto(teachers));
    }
    catch(error) {
        next(error)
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
const getAllAdmins = async (req, res, next) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "lastname"
    } = req.query;

    const { search } = req.body || {};    
    
    try {
        const admins = await usersService.getAllAdmins(itemsPerPage, page, orderBy, search, req.institutionId);
        res.json(toUserListResponseDto(admins));
    } 
    catch(error) {
        next(error)
    }
}

const getByPlate = async (req,res,next) => {
    const { plate } = req.params

    try{
        const user = await usersService.getByPlate(plate, req.institutionId);
        if(!user){
            return res.status(404).json({status:404, message: "User not found"});
        }
        res.json(toUserResponseDto(user));
    }
    catch(error){
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const getById = async (req, res, next) => {
    const { id } = req.params
    try{
        const teacherId = req.institutionRole === "teacher" ? req.user.id : null;
        const user = await usersService.getById(id, req.institutionId, teacherId)
        if (!user){
            return res.status(404).json({status: 404, message: "User not found", type:"custom"})
        }
        res.json(toUserResponseDto(user))
    }
    catch(error){
        next(error)
    }

}

const disableUser = async (req, res, next) => {
    const { id } = req.params
    try {
        const user = await usersService.disableUser(id, req.institutionId)
        if (!user){            
            return res.status(404).json({status: 404, message: "User not found", type:"custom"})
        }
        res.json({message: "User disabled" ,user: user.name})
    }
    catch(error ){
        next(error)        
    }
}

const updateUser = async (req, res, next) => {
    const { id } = req.params

    const updateData = toUpdateUserInputDto(req.body);
    try {
        const user = await usersService.update(id, updateData, req.institutionId)
        if (!user) {
            return res.status(404).json({ status: 404, message: "User not found" })
        }
        res.json({message: "Change was successfully", user: user.name})
    }
    catch (error) {
        next(error)
    }
}


const getAllByRole = async (req, res, next) => {
    const { role } = req.params;
    
    try {
        const users = await usersService.getAllByRole(role, req.institutionId);

        res.json(toUserListResponseDto(users));
    }
    catch (error) {
        next(error)
    }
}


module.exports = {
    createInstitutionMember,
    addInstitutionMembership,
    create,
    getAllStudents,
    getAllTeachers,
    getAllAdmins,
    getById,
    getByPlate,
    disableUser,
    updateUser,
    getAllByRole
}