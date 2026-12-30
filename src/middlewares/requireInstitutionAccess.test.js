const test = require("node:test");
const assert = require("node:assert/strict");
const { institutionsRepository } = require("../repositories");
const requireInstitutionAccess = require("./requireInstitutionAccess");

test("institution middleware rejects requests without an institution header", async () => {
    let forwardedError;

    await requireInstitutionAccess(
        { get: () => undefined, user: { id: 7 } },
        {},
        (error) => {
            forwardedError = error;
        }
    );

    assert.equal(forwardedError.statusCode, 400);
});

test("institution middleware requires membership and exposes its role", async () => {
    const originalGetMembership = institutionsRepository.getMembership;
    let lookup;
    let deniedError;
    let authorizedRequest;

    institutionsRepository.getMembership = async (userId, institutionId) => {
        lookup = [userId, institutionId];
        return institutionId === 2 ? { role: "teacher" } : null;
    };

    try {
        await requireInstitutionAccess(
            { get: () => "3", user: { id: 7 } },
            {},
            (error) => {
                deniedError = error;
            }
        );

        const request = { get: () => "2", user: { id: 7 } };
        await requireInstitutionAccess(request, {}, () => {
            authorizedRequest = request;
        });

        assert.deepEqual(lookup, [7, 2]);
        assert.equal(deniedError.statusCode, 403);
        assert.equal(authorizedRequest.institutionId, 2);
        assert.equal(authorizedRequest.institutionRole, "teacher");
    } finally {
        institutionsRepository.getMembership = originalGetMembership;
    }
});
