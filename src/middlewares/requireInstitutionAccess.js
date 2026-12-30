const { institutionsRepository } = require("../repositories");
const { BadRequestError, ForbiddenError } = require("../utils/errors");

const requireInstitutionAccess = async (req, res, next) => {
    const rawInstitutionId = req.get("x-institution-id");
    const institutionId = Number(rawInstitutionId);

    if (!rawInstitutionId || !Number.isSafeInteger(institutionId) || institutionId <= 0) {
        return next(new BadRequestError("A valid X-Institution-Id header is required"));
    }

    try {
        const globalRole = req.user.globalRole;
        if (globalRole === "super_admin") {
            const institution = await institutionsRepository.getById(institutionId);
            if (!institution) {
                return next(new ForbiddenError("This institution is unavailable"));
            }

            req.institutionId = institutionId;
            req.institutionRole = "admin";
            return next();
        }

        const membership = await institutionsRepository.getMembership(
            req.user.id,
            institutionId
        );

        if (!membership) {
            return next(new ForbiddenError("You do not have access to this institution"));
        }

        req.institutionId = institutionId;
        req.institutionRole = membership.role;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = requireInstitutionAccess;
