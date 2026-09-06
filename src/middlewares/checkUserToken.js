const { JWT_SECRET } = require("../config");
const { usersRepository } = require("../repositories");
const { UnauthorizedError } = require("../utils/errors")
const jwt = require('jsonwebtoken');

const checkUserToken = async ( req, res, next)=> {
    const { accessToken } = req.cookies    

    if (!accessToken){
        next(new UnauthorizedError('No Authorization header found'));
    }    

    try {
        const decodedToken = jwt.verify(accessToken, JWT_SECRET);        
        const user = await usersRepository.getById(decodedToken.sub);

        if(!user){
            next(new UnauthorizedError('Invalid token'));
        }
        
        req.user = user

        next();
    }
    catch(error){
        next(new UnauthorizedError('Not authorized'));
    }
}

module.exports = checkUserToken;