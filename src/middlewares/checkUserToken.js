const { JWT_SECRET } = require("../config");
const { usersRepository } = require("../repositories");
const { UnauthorizedError } = require("../utils/errors")
const jwt = require('jsonwebtoken');

const checkUserToken = async ( req, res, next)=> {
    const { accessToken } = req.cookies || {};

    if (!accessToken){
        return next(new UnauthorizedError('No Authorization header found'));
    }

    let decodedToken;
    try {
        decodedToken = jwt.verify(accessToken, JWT_SECRET);
    } catch (error) {
        return next(new UnauthorizedError('Not authorized'));
    }

    try {
        const user = await usersRepository.getById(decodedToken.sub);
        if (!user) {
            return next(new UnauthorizedError('Invalid token'));
        }

        req.user = user;
        return next();
    } catch (error) {
        return next(error);
    }
}

module.exports = checkUserToken;