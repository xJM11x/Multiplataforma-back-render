const test = require("node:test");
const assert = require("node:assert/strict");
const checkHasAdminPrivileges = require("./checkHasAdminPrivileges");

test("admin privilege middleware stops after rejecting a non-admin", () => {
    const calls = [];

    checkHasAdminPrivileges(
        { user: { role: "teacher" } },
        {},
        (error) => calls.push(error)
    );

    assert.equal(calls.length, 1);
    assert.equal(calls[0].statusCode, 403);
});

test("admin privilege requires the active institution role", () => {
    const calls = [];

    checkHasAdminPrivileges(
        { user: { role: "admin" }, institutionRole: "student" },
        {},
        (error) => calls.push(error)
    );

    assert.equal(calls.length, 1);
    assert.equal(calls[0].statusCode, 403);
});

test("a legacy user role cannot grant admin privileges without an institution role", () => {
    const calls = [];

    checkHasAdminPrivileges(
        { user: { role: "admin" } },
        {},
        (error) => calls.push(error)
    );

    assert.equal(calls.length, 1);
    assert.equal(calls[0].statusCode, 403);
});
