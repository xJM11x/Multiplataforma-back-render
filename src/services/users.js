const bcrypt = require('bcrypt');
const { BadRequestError } = require('../utils/errors');
const { usersRepository } = require('../repositories');
const { careerRepository } = require('../repositories');
const { NotFoundError } = require('../utils/errors');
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

const createInstitutionMember = async (user, institutionId) => {
    if (user.careerId) {
        const career = await careerRepository.getById(user.careerId, institutionId);
        if (!career) {
            throw new NotFoundError("Career not found in this institution");
        }
    }

    const hashedPassword = await bcrypt.hash(user.password, 10);
    return usersRepository.createInstitutionMember({
        ...user,
        password: hashedPassword
    }, institutionId);
}

const addInstitutionMembership = async (userId, membership, institutionId) => {
    const user = await usersRepository.getById(userId);
    if (!user) {
        throw new NotFoundError("User not found");
    }

    if (membership.careerId) {
        const career = await careerRepository.getById(membership.careerId, institutionId);
        if (!career) {
            throw new NotFoundError("Career not found in this institution");
        }
    }

    return usersRepository.addInstitutionMembership(
        userId,
        institutionId,
        membership
    );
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

const getById = async (id, institutionId, teacherId) => {
    return await usersRepository.getById(id, institutionId, teacherId);
}

const getByPlate = async (plate, institutionId) => {
    return await usersRepository.getByPlate(plate, institutionId);
}

const update = async (id, data, institutionId) => {
    if (data.career_id) {
        const career = await careerRepository.getById(data.career_id, institutionId);
        if (!career) {
            throw new NotFoundError("Career not found in this institution");
        }
    }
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
  createInstitutionMember,
  addInstitutionMembership,
  getById,
  getByPlate,
  update,
  disableUser,
  getAllTeachers,
  getAllAdmins,
  getAllStudents,
  getAllByRole
}
