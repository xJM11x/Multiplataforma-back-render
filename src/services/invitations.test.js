const test = require("node:test");
const assert = require("node:assert/strict");

const careerRepository = require("../repositories/career");
const invitationsRepository = require("../repositories/invitations");
const invitationMailer = require("./invitationMailer");
const invitationsService = require("./invitations");

test("institution student invitations require both student ID and career", async () => {
    const originalCreate = invitationsRepository.create;
    let created = false;
    invitationsRepository.create = async () => {
        created = true;
    };

    try {
        await assert.rejects(
            invitationsService.createInstitutionInvitation({
                name: "Ada",
                lastName: "Lovelace",
                email: "ada@example.test",
                role: "student",
                plate: "",
                careerId: null
            }, 17, 3),
            /student ID and career/
        );
        assert.equal(created, false);
    } finally {
        invitationsRepository.create = originalCreate;
    }
});

test("institution staff invitations cannot carry a student career", async () => {
    await assert.rejects(
        invitationsService.createInstitutionInvitation({
            name: "Ada",
            lastName: "Lovelace",
            email: "ada@example.test",
            role: "teacher",
            careerId: 8
        }, 17, 3),
        /Only student invitations/
    );
});

test("institution invitations persist only a token hash and email a one-time link", async () => {
    const originalCreate = invitationsRepository.create;
    const originalSendEmail = invitationMailer.sendInvitationEmail;
    const originalGetCareer = careerRepository.getById;
    let storedInvitation;
    let email;
    invitationsRepository.create = async (invitation) => {
        storedInvitation = invitation;
    };
    invitationMailer.sendInvitationEmail = async (message) => {
        email = message;
    };
    careerRepository.getById = async () => ({ id: 8 });

    try {
        const requestStartedAt = Date.now();
        await invitationsService.createInstitutionInvitation({
            name: "Ada",
            lastName: "Lovelace",
            email: " ADA@EXAMPLE.TEST ",
            role: "student",
            plate: "A-123",
            careerId: 8
        }, 17, 3);

        const token = new URL(email.link).pathname.split("/").pop();
        assert.equal(storedInvitation.email, "ada@example.test");
        assert.notEqual(storedInvitation.tokenHash, token);
        assert.equal(storedInvitation.role, "student");
        assert.equal(storedInvitation.institutionId, 17);
        assert.equal(storedInvitation.createdBy, 3);
        assert.equal(email.email, "ada@example.test");
        const expiryTime = Date.parse(storedInvitation.expiresAt);
        assert.ok(expiryTime > requestStartedAt + 23 * 60 * 60 * 1000);
        assert.ok(expiryTime <= requestStartedAt + 24 * 60 * 60 * 1000);
    } finally {
        invitationsRepository.create = originalCreate;
        invitationMailer.sendInvitationEmail = originalSendEmail;
        careerRepository.getById = originalGetCareer;
    }
});

test("global administrator invitations have no institution membership", async () => {
    const originalCreate = invitationsRepository.create;
    const originalSendEmail = invitationMailer.sendInvitationEmail;
    let storedInvitation;
    invitationsRepository.create = async (invitation) => {
        storedInvitation = invitation;
    };
    invitationMailer.sendInvitationEmail = async () => {};

    try {
        await invitationsService.createGlobalAdminInvitation({
            name: "Grace",
            lastName: "Hopper",
            email: "grace@example.test"
        }, 2);

        assert.equal(storedInvitation.globalRole, "super_admin");
        assert.equal(storedInvitation.institutionId, null);
        assert.equal(storedInvitation.role, null);
        assert.equal(storedInvitation.careerId, null);
    } finally {
        invitationsRepository.create = originalCreate;
        invitationMailer.sendInvitationEmail = originalSendEmail;
    }
});

test("failed email delivery removes the unusable invitation", async () => {
    const originalCreate = invitationsRepository.create;
    const originalDelete = invitationsRepository.deleteByTokenHash;
    const originalSendEmail = invitationMailer.sendInvitationEmail;
    let removedTokenHash;
    invitationsRepository.create = async () => {};
    invitationsRepository.deleteByTokenHash = async (tokenHash) => {
        removedTokenHash = tokenHash;
    };
    invitationMailer.sendInvitationEmail = async () => {
        throw new Error("SMTP failed");
    };

    try {
        await assert.rejects(
            invitationsService.createGlobalAdminInvitation({
                name: "Grace",
                lastName: "Hopper",
                email: "grace@example.test"
            }, 2),
            /invitation email could not be sent/
        );
        assert.match(removedTokenHash, /^[a-f0-9]{64}$/);
    } finally {
        invitationsRepository.create = originalCreate;
        invitationsRepository.deleteByTokenHash = originalDelete;
        invitationMailer.sendInvitationEmail = originalSendEmail;
    }
});
