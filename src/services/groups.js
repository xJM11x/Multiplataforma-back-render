const { User, Group } = require("../models");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const create = async (group) => {
    const teacher = await User.findById(group.teacher);
    let groupCreated

    if (!teacher){
        throw new NotFoundError('Teacher not found!');
    }

    if (teacher.role !== 'teacher' && teacher.role !== 'admin'){
        throw new BadRequestError('The user is not a teacher!')
    }
    try{
        groupCreated = await Group.create(group);
    }
    catch(error){
        if(error.code === 11000){
            throw new BadRequestError('The Group already exist');
        }
        throw new BadRequestError('Error');
    }
    return groupCreated;
}

const getAll = async () => {
    return await Group.find().populate('teacher');
}

const getById = async (id) => {
    return await Group.findById(id).populate('teacher').populate('students')
}

const getForTeacher = async (teacherId) => {
    return await Group.find({teacher: teacherId}).populate('students')
}

const addStudent = async (groupId,studentId) => {
    const student = await User.findById(studentId);

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await Group.findById(groupId).populate('teacher').populate('students');

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    if (group.students.some(student => student._id.toString() === studentId)){
        throw new BadRequestError('Student already in group');
    }

    group.students.push(student);

    return await group.save();
}

const addStudentByPlate = async (groupId,plate) => {
    
    const student = await User.findOne({ plate: plate, isActive: true });

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await Group.findById(groupId).populate('teacher').populate('students');

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    if (group.students.some(student => student._id.toString() === studentId)){
        throw new BadRequestError('Student already in group');
    }

    group.students.push(student);

    return await group.save();
}

const removeStudent = async (groupId, studentId) => {
    const student = await User.findById(studentId);

    if (!student){
        throw new NotFoundError('Student not found!');
    }

    const group = await Group.findById(groupId).populate('teacher').populate('students');

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    if (!group.students.some(student => student._id.toString() === studentId)){
        throw new BadRequestError('Student not in group!');
    }

    group.students = group.students.filter(student => student._id.toString() !== studentId);

    return await group.save();
}

const changeTeacher = async (groupId, teacherId) => {
    const teacher = await User.findById(teacherId);

    if (!teacher){
        throw new NotFoundError('Teacher not found!');
    }

    if (teacher.role !== 'teacher' && teacher.role !== 'admin'){
        throw new NotFoundError('The user not is a teacher');
    }

    const group = Group.findById(groupId).populate('teacher').populate('students');

    if (!group){
        throw new NotFoundError('Group not found!');
    }

    if (group.teacher === teacherId){
        throw new BadRequestError("Teacher already in the group");
    }

    group.teacher = teacherId

    return await group.save();
}

const remove= async (id) => {
    const group = await Group.findById(id)

    if (!group) {
        throw new NotFoundError('Group not found!');
    }

    return await Group.findByIdAndDelete(id);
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
    remove
}


