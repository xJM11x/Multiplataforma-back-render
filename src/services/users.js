const bcrypt = require('bcrypt');
const { usersRepositorie } = require('../repositories');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

const create = async user => {
    // Cifrar la contraseña
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const newUser = await usersRepositorie.create({ ...user, password: hashedPassword });
    const payload = { sub: newUser.id, newUser };    

    // Creacion del access token con los datos del usuario
    const accessToken = jwt.sign(payload, JWT_SECRET, {expiresIn: "1d"})
    const credentials = {
        user: newUser,
        accessToken
    };

    return credentials;    
}

const getAllStudents = async (itemsPerPage, page, orderBy, status, groupId, teacherId, search) => {
    return await usersRepositorie.getAllStudents(itemsPerPage, page, orderBy, status, groupId, teacherId, search);
}

const getAllTeachers = async (itemsPerPage, page, orderBy, status, groupId, search) => {
    return await usersRepositorie.getAllTeachers(itemsPerPage, page, orderBy, status, groupId, search);
}

const getAllAdmins = async (itemsPerPage, page, orderBy, search) => {
    return await usersRepositorie.getAllAdmins(itemsPerPage, page, orderBy, search);
}

const getById = async id => {
    return await usersRepositorie.getById(id);
}

const getByPlate = async plate => {
    return await usersRepositorie.getByPlate(plate);
}

const update = async (id, data) => {        
    return await usersRepositorie.update(id, data);
}

const disableUser = async id => {
    return await usersRepositorie.disableUser(id);
}

const getAllByRole = async role => {
    if(role !== "teacher" && role !== "admin" && role !== "all"){    
        throw new BadRequestError('Role not permited');    
    }
    return await usersRepositorie.getAllByRole(role);
}

module.exports = {
  create,  
  getById,
  getByPlate,
  update,
  disableUser,
  getAllTeachers,
  getAllAdmins,
  getAllStudents,
  getAllByRole
}
