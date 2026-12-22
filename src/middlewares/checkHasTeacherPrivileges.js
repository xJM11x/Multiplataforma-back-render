const { ForbiddenError } = require("../utils/errors");

const checkHasTeacherPrivileges = ( req, res, next ) => {
    const role = req.institutionRole;

    if (role !== 'teacher' && role !== "admin"){
        return next(new ForbiddenError("Forbidden!"));
    }

    next();
}

module.exports = checkHasTeacherPrivileges;