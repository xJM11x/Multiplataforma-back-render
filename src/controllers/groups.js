const { groupsService } = require("../services")


const create = async (req, res, next) => {
    const { name, career, teacher} = req.body;
    try {
        const createdGroup = await groupsService.create(name, career, teacher);  
        res.status(201).json(createdGroup);
    }
    catch (error) {
        return res.status(400).json({ status: 400, message: error.message });
    }    
}

const getAll = async (req, res) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+name"
    } = req.query;

    const { search } = req.body || {};

    try {
        const groups = await groupsService.getAll(itemsPerPage, page, orderBy, search);
        res.json(groups)
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}

const getStudents = async (req, res, next) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+name"
    } = req.query;
    
    const { search } = req.body || {};    
    const {groupId} = req.params;
    
    try{
        const students = await groupsService.getStudents(groupId,itemsPerPage, page, orderBy, search);
        res.status(200).json(students);
    }
    catch(error){
        next(error);
    }
}

const getById = async (req, res) => {
    const { id } = req.params;

    try {
        const group = await groupsService.getById(id);
        res.json(group);
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}

/**
 * Endpoint para obtener grupos del maestro paginados
 * 
 * Query params:
 * ?page=1
 * ?itemsPerPage=10
 * ?orderBy=+name
 */
const getForTeacher = async (req, res) => {    
    const { id: teacherId } = req.user;

    try {
        const group = await groupsService.getForTeacher(teacherId);

        res.json(group);
    }
    catch(error){
        return res.status(400).json({ status: 400, message: error.message })
    }
    
}

const addStudent = async (req, res, next) => {
    const { groupId, studentId } = req.params;

    try {
        const group = await groupsService.addStudent(groupId, studentId);
        
        res.json(group);        
    }
    catch (error) {
        next(error);
    }
}

const addStudentByPlate = async (req,res,next) => {
    const { groupId, studentPlate} = req.params;
    
    try {
        const group = await groupsService.addStudentByPlate(groupId, studentPlate);
        
        res.json(group);
    }
    catch (error){
        next(error);
    }
}

const removeStudent = async (req, res, next) => {
    const { groupId, studentId } = req.params;    

    try{
        const group = await groupsService.removeStudent(groupId, studentId);

        res.json(group);
    }
    catch (error) {
        next (error);
    }
}

const changeTeacher = async (req, res, next) => {
    const { groupId, teacherId } = req.params;

    try{
        const group = await groupsService.changeTeacher(groupId, teacherId);

        res.json(group);
    }
    catch (error){
        next(error);
    }
}

const remove = async (req, res, next) => {
    const { id } = req.params;

    try{
        const group = await groupsService.remove(id);
        res.json(group);        
    }
    catch (error){
        next(error);
    }
}

const getGroups = async (req,res,next) => {
    try{
        const groups = await groupsService.getGroups();
        res.json(groups);
    }
    catch(error){
        next(error);
    }
}


module.exports = {
  create,
  getAll,
  getById,
  getForTeacher,
  addStudent,
  addStudentByPlate,
  removeStudent,
  changeTeacher,
  remove,
  getStudents,
  getGroups
}