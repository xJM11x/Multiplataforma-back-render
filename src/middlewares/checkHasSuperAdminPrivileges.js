const { ForbiddenError } = require("../utils/errors");

const checkHasSuperAdminPrivileges = (req, res, next) => {
    if (req.user?.globalRole !== "super_admin") {
        return next(new ForbiddenError("Super administrator privileges required"));
    }

    next();
};

module.exports = checkHasSuperAdminPrivileges;
