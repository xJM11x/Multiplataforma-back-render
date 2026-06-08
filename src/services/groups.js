const { usersRepositorie, groupsRepositorie } = require("../repositories");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const create = async (name, career, teacher) => {
    let groupCreated;
    try{
        const foundTeacher = await usersRepositorie.getById(teacher);

        if (!foundTeacher){
            throw new NotFoundError('Teacher not found!');
        }

        if (foundTeacher.role !== 'teacher' && foundTeacher.role !== 'admin'){
            throw new BadRequestError('The user is not a teacher!')
        }
        groupCreated = await groupsRepositorie.create(name, career, teacher);        
    }
    catch(error){
        if(error.code === 11000){
            throw new BadRequestError('The Group already exist');
        }
        throw new BadRequestError("Internal server error");
    }
    return groupCreated;
}

const getAll = async (itemsPerPage, page, orderBy, search) => {
    return await groupsRepositorie.getAll(itemsPerPage, page, orderBy, search);
}

const getStudents = async (groupId, itemsPerPage, page, orderBy, search) => {
    return await groupsRepositorie.getStudents(groupId, itemsPerPage, page, orderBy, search);
}


const getById = async (id) => {
    const groupFound = await groupsRepositorie.getById(id);
    if(!groupFound){
        throw new NotFoundError('Group not found!');
    }

    return groupFound;
}

const getForTeacher = async (teacherId) => {
    const teacher = await usersRepositorie.getById(teacherId);

    if (!teacher){
        throw new NotFoundError('Teacher not found!');
    }

    return await groupsRepositorie.getForTeacher(teacherId)
}

const addStudent = async (groupId,studentId) => {
    const student = await usersRepositorie.getById(studentId);

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await groupsRepositorie.getById(groupId);

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    const user = await groupsRepositorie.checkStudentInGroup(groupId, studentId);    

    if (user.exists){
        throw new BadRequestError('Student already in group');
    }

    return await groupsRepositorie.addUserToGroup(groupId, studentId, "student");
}

const addStudentByPlate = async (groupId,plate) => {
    const student = await usersRepositorie.getByPlate(plate);
    
    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await groupsRepositorie.getById(groupId);

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    const user = await groupsRepositorie.checkStudentInGroup(groupId, student.id);

    if (user.exists){
        throw new BadRequestError('Student already in group');
    }

    return await groupsRepositorie.addUserToGroup(groupId, student.id, "student");
}

const removeStudent = async (groupId, studentId) => {    
    const student = await usersRepositorie.getById(studentId);

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await groupsRepositorie.getById(groupId);    

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    const userExist = await groupsRepositorie.checkStudentInGroup(groupId, student.id);

    if (!userExist){
        throw new BadRequestError('Student not in group');
    }

    const removed = await groupsRepositorie.removeStudent(groupId, studentId);     

    if (!removed) {
        throw new NotFoundError('Group not found!');
    }

    return removed;
}

const changeTeacher = async (groupId, teacherId) => {
    const teacher = await usersRepositorie.getById(teacherId);

    if (!teacher){
        throw new NotFoundError('Teacher not found!');
    }

    if (teacher.role !== 'teacher' && teacher.role !== 'admin'){
        throw new NotFoundError('The user not is a teacher');
    }

    const group = await groupsRepositorie.getById(groupId);    

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    if (group.teacher_id === teacherId){
        throw new BadRequestError("Teacher already in the group");
    }

    const new_teacher = groupsRepositorie.changeTeacher(groupId, teacherId);

    if(!new_teacher){
        throw new BadRequestError("Internal Server Error");
    }

    return await new_teacher;
}

const remove = async (id) => {
    const deleted = groupsRepositorie.removeGroup(id);    

    if (!deleted) {
        throw new NotFoundError('Group not found!');
    }
    
    return await deleted;
}

const getGroups = async () => {
    const groups = groupsRepositorie.getGroups();

    if(!groups){
        throw new NotFoundError('Groups not found!');
    }
    
    return await groups;
}

module.exports= {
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


