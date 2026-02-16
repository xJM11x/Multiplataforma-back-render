const { JWT_SECRET } = require("../config");
const { UnauthorizedError } = require("../utils/errors")
const jwt = require('jsonwebtoken');

const checkUserToken = async ( req, res, next)=> {
    const { accessToken } = req.cookies

    if (!accessToken){
        next(new UnauthorizedError('No Authorization header found'));
    }    

    try {
        const decodedToken = jwt.verify(accessToken, JWT_SECRET);
    }
    catch(error){

    }
}