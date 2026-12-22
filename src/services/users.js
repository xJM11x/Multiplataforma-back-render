const bcrypt = require('bcrypt');
const { BadRequestError } = require('../utils/errors');
const { usersRepository } = require('../repositories');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

const create = async user => {
    // Cifrar la contraseña
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const newUser = await usersRepository.create({ ...user, password: hashedPassword });
    const payload = { sub: newUser.id };

    // Creacion del access token con los datos del usuario
    const accessToken = jwt.sign(payload, JWT_SECRET, {expiresIn: "1d"})
    const credentials = {
        user: newUser,
        accessToken
    };

    return credentials;    
}

const getAllStudents = async (itemsPerPage, page, orderBy, status, groupId, teacherId, search, institutionId) => {
    return await usersRepository.getAllStudents(itemsPerPage, page, orderBy, status, groupId, teacherId, search, institutionId);
}

const getAllTeachers = async (itemsPerPage, page, orderBy, status, groupId, search, institutionId) => {
    return await usersRepository.getAllTeachers(itemsPerPage, page, orderBy, status, groupId, search, institutionId);
}

const getAllAdmins = async (itemsPerPage, page, orderBy, search, institutionId) => {
    return await usersRepository.getAllAdmins(itemsPerPage, page, orderBy, search, institutionId);
}

const getById = async (id, institutionId) => {
    return await usersRepository.getById(id, institutionId);
}

const getByPlate = async (plate, institutionId) => {
    return await usersRepository.getByPlate(plate, institutionId);
}

const update = async (id, data, institutionId) => {
    return await usersRepository.update(id, data, institutionId);
}

const disableUser = async (id, institutionId) => {
    return await usersRepository.disableUser(id, institutionId);
}

const getAllByRole = async (role, institutionId) => {
    if(role !== "teacher" && role !== "admin" && role !== "all"){    
        throw new BadRequestError('Role not permited');    
    }
    return await usersRepository.getAllByRole(role, institutionId);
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
