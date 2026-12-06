const test = require("node:test");
const assert = require("node:assert/strict");

const checkHasTeacherPrivileges = require("./checkHasTeacherPrivileges");

test("teacher privilege middleware stops after rejecting a student", () => {
    const calls = [];

    checkHasTeacherPrivileges(
        { user: { role: "student" } },
        {},
        (error) => calls.push(error)
    );

    assert.equal(calls.length, 1);
    assert.equal(calls[0].statusCode, 403);
});

test("teacher privilege middleware accepts teachers and administrators", () => {
    for (const role of ["teacher", "admin"]) {
        const calls = [];

        checkHasTeacherPrivileges(
            { user: { role } },
            {},
            (error) => calls.push(error)
        );

        assert.deepEqual(calls, [undefined]);
    }
});
