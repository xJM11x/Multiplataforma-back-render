const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { BadRequestError } = require('../utils/errors');
const { JWT_SECRET, JWT_REFRESH_SECRET } = require('../config');
const { usersRepository } = require('../repositories');

const login = async (email,password) => {        
    const user = await usersRepository.getCredentialsByEmail(email);
        
    if (!user){        
        throw new BadRequestError("Invalid email or password");        
    }

    const isValidPassword = await bcrypt.compare(password,user.password);

    if (!isValidPassword){
        throw new BadRequestError("Invalid email or password");
    }
    const payload = { sub: user.id };
    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: "1d" });
    const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: "7d" } );
    
    const credentials = {
        accessToken,
        refreshToken,        
        plate: user.plate,
        name: user.name,
        lastName: user.last_name,
        email: user.email,
        globalRole: user.globalRole,
    }
    
    return credentials;
}

module.exports = {
    login
}