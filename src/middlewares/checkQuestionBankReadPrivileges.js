const { ForbiddenError } = require("../utils/errors");

const checkQuestionBankReadPrivileges = (req, res, next) => {
    const role = req.institutionRole;

    if (
        req.user?.globalRole !== "super_admin"
        && role !== "teacher"
        && role !== "admin"
    ) {
        return next(new ForbiddenError("You cannot access the question bank"));
    }

    next();
};

module.exports = checkQuestionBankReadPrivileges;
