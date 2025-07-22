const { User } = require('../models/index.js')
const { JWT_SECRET } = require('../config')
const { UnauthorizedError } = require('../utils/errors.js')
const jwt = require('jsonwebtoken')

const checkUserToken = async (req, res, next) => {
    const { accessToken } = req.cookies
    
    if (!accessToken) {
        next(new UnauthorizedError('No Authorization header found'));
    }

    try {
        const decodedToken = jwt.verify(accessToken, JWT_SECRET);
        console.log(decodedToken);

        const user = await User.findById(decodedToken.sub);

        req.user = user
        if(!user){
            next(new UnauthorizedError('Invalid token'));
        }

        next();
    }catch(error){
        next(new UnauthorizedError('Not authorized'));
    }
}

module.exports = checkUserToken;