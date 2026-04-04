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

const getAllWithRole = async (role, itemsPerPage, page, orderBy) => {
    return await usersRepositorie.getAllWithRole(role, itemsPerPage, page, orderBy);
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

module.exports = {
  create,
  getAllWithRole,
  getById,
  getByPlate,
  update,
  disableUser
}
