const { invitationsService } = require("../services");
const { BadRequestError } = require("../utils/errors");

const createInstitutionInvitation = async (req, res, next) => {
    try {
        const invitation = await invitationsService.createInstitutionInvitation(
            req.body,
            req.institutionId,
            req.user.id
        );
        res.status(202).json(invitation);
    } catch (error) {
        next(error);
    }
};

const createGlobalAdminInvitation = async (req, res, next) => {
    try {
        const invitation = await invitationsService.createGlobalAdminInvitation(
            req.body,
            req.user.id
        );
        res.status(202).json(invitation);
    } catch (error) {
        next(error);
    }
};

const getInvitation = async (req, res, next) => {
    try {
        const invitation = await invitationsService.getInvitation(req.params.token);
        res.status(200).json(invitation);
    } catch (error) {
        next(error);
    }
};

const acceptInvitation = async (req, res, next) => {
    const { password, passwordConfirmation } = req.body;
    if (password !== passwordConfirmation) {
        return next(new BadRequestError("Passwords do not match"));
    }

    try {
        const result = await invitationsService.acceptInvitation(
            req.params.token,
            password
        );
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createInstitutionInvitation,
    createGlobalAdminInvitation,
    getInvitation,
    acceptInvitation
};
