const { ForbiddenError } = require("../utils/errors");

const checkHasAdminPrivileges = ( req, res, next ) => {
    const role = req.institutionRole;

    if (role !== 'admin'){
        return next(new ForbiddenError("Forbidden!"));
    }

    next();
}

module.exports = checkHasAdminPrivileges;