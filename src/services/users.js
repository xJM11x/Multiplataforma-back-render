const bcrypt = require('bcrypt');
const { usersRepositorie } = require('../repositories');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

const create = async user => {
    // Cifrar la contraseña
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const newUser = await usersRepositorie.create({ ...user, password: hashedPassword });
    const payload = { sub: newUser.id, newUser };
    
    // BORRAR
    console.log(newUser);

    const accessToken = jwt.sign(payload, JWT_SECRET, {expiresIn: "1d"})
    const credentials = {
        user: newUser,
        accessToken
    };

    return credentials;    
}

const getAllWithRole = async role => {
    return await usersRepositorie.getAllWithRole(role);
}

const getById = async id => {
    return await usersRepositorie.getById(id);
}

const getByPlate = async plate => {
    return await usersRepositorie.getByPlate(plate);
}

const update = async (id, data) => {
    let newData;
    if (data.password){
        const hashedPassword = await bcrypt.hash(data.password, 10);
        newData = { ...data, password: hashedPassword };
    };
    newData = { ...userData };

    newData = await usersRepositorie.update(id, newData);
}