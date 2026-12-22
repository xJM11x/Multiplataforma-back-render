const test = require("node:test");
const assert = require("node:assert/strict");
const checkHasSuperAdminPrivileges = require("./checkHasSuperAdminPrivileges");

test("question-bank mutation requires the global super-admin role", () => {
    let forwardedError;

    checkHasSuperAdminPrivileges(
        { user: { globalRole: null } },
        {},
        (error) => {
            forwardedError = error;
        }
    );

    assert.ok(forwardedError);

    let passed = false;
    checkHasSuperAdminPrivileges(
        { user: { globalRole: "super_admin" } },
        {},
        () => {
            passed = true;
        }
    );

    assert.equal(passed, true);
});
