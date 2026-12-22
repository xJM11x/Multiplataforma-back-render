const { groupsService } = require("../services")
const {
    toGroupResponseDto,
    toGroupListResponseDto,
    toGroupStudentListResponseDto,
    toGroupMembershipResponseDto
} = require("../dtos/group/group.mapper");


const create = async (req, res, next) => {
    const { name, career} = req.body;
    try {
        const createdGroup = await groupsService.create(name, career, req.institutionId);
        res.status(201).json(toGroupResponseDto(createdGroup));
    }
    catch (error) {
        next(error);        
    }    
}

const getAll = async (req, res, next) => {
    const {        
        itemsPerPage = 10,
        page = 1,
        orderBy = "+name"
    } = req.query;

    const { search } = req.body || {};

    try {
        const groups = await groupsService.getAll(itemsPerPage, page, orderBy, search, req.institutionId);
        res.json(toGroupListResponseDto(groups))
    }
    catch(error) {
        next(error);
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
        const students = await groupsService.getStudents(
            groupId,
            itemsPerPage,
            page,
            orderBy,
            search,
            req.institutionId,
            req.user.id,
            req.institutionRole
        );
        res.status(200).json(toGroupStudentListResponseDto(students));
    }
    catch(error){
        next(error)
    }
}

const getById = async (req, res, next) => {
    const { id } = req.params;

    try {
        const group = await groupsService.getByIdForUser(
            id,
            req.institutionId,
            req.user.id,
            req.institutionRole
        );
        res.json(toGroupResponseDto(group));
    }
    catch(error) {
        next(error)        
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
const getForTeacher = async (req, res, next) => {    
    const { id: teacherId } = req.user;

    try {
        const group = await groupsService.getForTeacher(teacherId, req.institutionId);

        res.json(toGroupListResponseDto(group));
    }
    catch(error){
        next(error)
    }
    
}

const addStudent = async (req, res, next) => {
    const { groupId, studentId } = req.params;

    try {
        const group = await groupsService.addStudent(groupId, studentId, req.institutionId);
        
        res.json(toGroupMembershipResponseDto(group));
    }
    catch (error) {
        next(error);
    }
}

const addStudentByPlate = async (req,res,next) => {
    const { groupId, studentPlate} = req.params;
    
    try {
        const group = await groupsService.addStudentByPlate(groupId, studentPlate, req.institutionId);
        
        res.json(toGroupMembershipResponseDto(group));
    }
    catch (error){
        next(error);
    }
}

const removeStudent = async (req, res, next) => {
    const { groupId, studentId } = req.params;    

    try{
        const group = await groupsService.removeStudent(
            groupId,
            studentId,
            req.institutionId,
            req.user.id,
            req.institutionRole
        );

        res.json(toGroupMembershipResponseDto(group));
    }
    catch (error) {
        next (error);
    }
}

const changeTeacher = async (req, res, next) => {
    const { groupId, teacherId } = req.params;

    try{
        const group = await groupsService.changeTeacher(groupId, teacherId, req.institutionId);

        res.json(toGroupMembershipResponseDto(group));
    }
    catch (error){
        next(error);
    }
}

const remove = async (req, res, next) => {
    const { id } = req.params;

    try{
        const group = await groupsService.remove(id, req.institutionId);
        res.json(toGroupResponseDto(group));
    }
    catch (error){
        next(error);
    }
}

const getGroups = async (req,res,next) => {
    try{
        const groups = await groupsService.getGroups(req.institutionId);
        res.json(toGroupListResponseDto(groups));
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