const { usersRepository, groupsRepository, careerRepository, institutionsRepository } = require("../repositories");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const create = async (name, career, institutionId) => {
    let groupCreated;
    try{
        const foundCareer = await careerRepository.getById(career, institutionId);

        if (!foundCareer){
            throw new NotFoundError('Career not found!');
        }

        groupCreated = await groupsRepository.create(name, career, institutionId);
    }
    catch(error){
        if(error.code === 11000){
            throw new BadRequestError('The Group already exist');
        }
        throw new BadRequestError("Internal server error");
    }
    return groupCreated;
}

const getAll = async (itemsPerPage, page, orderBy, search, institutionId) => {
    return await groupsRepository.getAll(itemsPerPage, page, orderBy, search, institutionId);
}

const getStudents = async (
    groupId,
    itemsPerPage,
    page,
    orderBy,
    search,
    institutionId,
    requesterId,
    role
) => {
    if (role === "teacher") {
        const group = await groupsRepository.getByIdAndTeacher(
            groupId,
            requesterId,
            institutionId
        );
        if (!group) {
            throw new NotFoundError("Group not found");
        }
    }

    return await groupsRepository.getStudents(groupId, itemsPerPage, page, orderBy, search, institutionId);
}


const getById = async (id, institutionId) => {
    const groupFound = await groupsRepository.getById(id, institutionId);
    if(!groupFound){
        throw new NotFoundError('Group not found!');
    }

    return groupFound;
}

const getByIdForUser = async (id, institutionId, userId, role) => {
    if (role === "teacher") {
        const group = await groupsRepository.getByIdAndTeacher(id, userId, institutionId);
        if (!group) {
            throw new NotFoundError("Group not found");
        }
        return group;
    }

    return getById(id, institutionId);
}

const getForTeacher = async (teacherId, institutionId) => {
    const teacher = await usersRepository.getById(teacherId);

    if (!teacher){
        throw new NotFoundError('Teacher not found!');
    }

    return await groupsRepository.getForTeacher(teacherId, institutionId)
}

const addStudent = async (groupId,studentId, institutionId) => {
    const student = await usersRepository.getById(studentId);

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await groupsRepository.getById(groupId, institutionId);

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    const membership = await institutionsRepository.getMembership(studentId, institutionId);
    if (!membership || membership.role !== "student") {
        throw new NotFoundError('Student not found in this institution');
    }
    const user = await groupsRepository.checkStudentInGroup(groupId, studentId);    

    if (user.exists){
        throw new BadRequestError('Student already in group');
    }

    return await groupsRepository.addUserToGroup(groupId, studentId, "student", institutionId);
}

const addStudentByPlate = async (groupId,plate, institutionId) => {
    const student = await usersRepository.getByPlate(plate, institutionId);
    
    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await groupsRepository.getById(groupId, institutionId);

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    const membership = await institutionsRepository.getMembership(student.id, institutionId);
    if (!membership || membership.role !== "student") {
        throw new NotFoundError('Student not found in this institution');
    }
    const user = await groupsRepository.checkStudentInGroup(groupId, student.id);

    if (user.exists){
        throw new BadRequestError('Student already in group');
    }

    return await groupsRepository.addUserToGroup(groupId, student.id, "student", institutionId);
}

const removeStudent = async (groupId, studentId, institutionId, requesterId, role) => {
    const student = await usersRepository.getById(studentId);

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await groupsRepository.getById(groupId, institutionId);

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    if (
        role === "teacher"
        && !(await groupsRepository.getByIdAndTeacher(groupId, requesterId, institutionId))
    ) {
        throw new NotFoundError("Group not found");
    }

    const userExist = await groupsRepository.checkStudentInGroup(groupId, student.id);

    if (!userExist){
        throw new BadRequestError('Student not in group');
    }

    const removed = await groupsRepository.removeStudent(groupId, studentId);     

    if (!removed) {
        throw new NotFoundError('Group not found!');
    }

    return removed;
}

const changeTeacher = async (groupId, teacherId, institutionId) => {
    const teacher = await usersRepository.getById(teacherId);

    if (!teacher){
        throw new NotFoundError('Teacher not found!');
    }

    const group = await groupsRepository.getById(groupId, institutionId);

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    const membership = await institutionsRepository.getMembership(teacherId, institutionId);
    if (!membership || !["teacher", "admin"].includes(membership.role)) {
        throw new NotFoundError('Teacher not found in this institution');
    }

    const new_teacher = groupsRepository.changeTeacher(groupId, teacherId, institutionId);

    if(!new_teacher){
        throw new BadRequestError("Internal Server Error");
    }

    return await new_teacher;
}

const remove = async (id, institutionId) => {
    const deleted = groupsRepository.removeGroup(id, institutionId);

    if (!deleted) {
        throw new NotFoundError('Group not found!');
    }
    
    return await deleted;
}

const getGroups = async (institutionId) => {
    const groups = groupsRepository.getGroups(institutionId);

    if(!groups){
        throw new NotFoundError('Groups not found!');
    }
    
    return await groups;
}

module.exports= {
    create,
    getAll,
    getById,
    getByIdForUser,
    getForTeacher,
    addStudent,
    addStudentByPlate,
    removeStudent,
    changeTeacher,
    remove,
    getStudents,
    getGroups
}


