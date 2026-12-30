const crypto = require("node:crypto");
const bcrypt = require("bcrypt");
const { FRONTEND_URL } = require("../config");
const { BadRequestError, NotFoundError, ServiceUnavailableError } = require("../utils/errors");
const { careerRepository } = require("../repositories");
const invitationsRepository = require("../repositories/invitations");
const invitationMailer = require("./invitationMailer");

const INVITATION_LIFETIME_MS = 24 * 60 * 60 * 1000;

const hashToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

const createInvitation = async (data, permissions) => {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + INVITATION_LIFETIME_MS);
    const invitation = {
        ...data,
        email: data.email.trim().toLowerCase(),
        tokenHash,
        expiresAt,
        ...permissions
    };

    await invitationsRepository.create(invitation);

    try {
        const link = new URL(`/activate/${token}`, FRONTEND_URL).toString();
        await invitationMailer.sendInvitationEmail({
            email: invitation.email,
            name: invitation.name,
            link,
            expiresAt
        });
    } catch (error) {
        await invitationsRepository.deleteByTokenHash(tokenHash);
        if (error instanceof ServiceUnavailableError) {
            throw error;
        }
        throw new ServiceUnavailableError("The invitation email could not be sent");
    }

    return { message: "Invitation email sent" };
};

const createInstitutionInvitation = async (data, institutionId, createdBy) => {
    if (data.role === "student") {
        if (!data.plate?.trim() || !data.careerId) {
            throw new BadRequestError("Students require a student ID and career");
        }
    } else if (data.careerId) {
        throw new BadRequestError("Only student invitations can include a career");
    }

    if (data.careerId) {
        const career = await careerRepository.getById(data.careerId, institutionId);
        if (!career) {
            throw new NotFoundError("Career not found in this institution");
        }
    }

    return createInvitation(data, {
        institutionId,
        role: data.role,
        globalRole: null,
        careerId: data.careerId || null,
        createdBy
    });
};

const createGlobalAdminInvitation = async (data, createdBy) =>
    createInvitation(data, {
        institutionId: null,
        role: null,
        globalRole: "super_admin",
        careerId: null,
        createdBy
    });

const getInvitation = async (token) => {
    if (!/^[a-f0-9]{64}$/i.test(token)) {
        throw new NotFoundError("Invitation not found or expired");
    }
    const invitation = await invitationsRepository.getByTokenHash(hashToken(token));
    if (!invitation) {
        throw new NotFoundError("Invitation not found or expired");
    }
    return invitation;
};

const acceptInvitation = async (token, password) => {
    if (!/^[a-f0-9]{64}$/i.test(token)) {
        throw new NotFoundError("Invitation not found or expired");
    }
    const user = await invitationsRepository.accept(
        hashToken(token),
        await bcrypt.hash(password, 10)
    );
    if (!user) {
        throw new NotFoundError("Invitation not found or expired");
    }
    return { message: "Account activated" };
};

module.exports = {
    createInstitutionInvitation,
    createGlobalAdminInvitation,
    getInvitation,
    acceptInvitation
};
