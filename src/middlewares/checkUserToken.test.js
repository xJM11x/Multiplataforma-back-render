const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config");
const { usersRepository } = require("../repositories");
const checkUserToken = require("./checkUserToken");

test("token middleware rejects a missing cookie exactly once", async () => {
    const calls = [];

    await checkUserToken({ cookies: {} }, {}, (error) => calls.push(error));

    assert.equal(calls.length, 1);
    assert.equal(calls[0].statusCode, 401);
});

test("token middleware passes database errors to the error handler", async () => {
    const originalGetById = usersRepository.getById;
    const databaseError = new Error("database unavailable");
    const calls = [];

    usersRepository.getById = async () => {
        throw databaseError;
    };

    try {
        await checkUserToken(
            { cookies: { accessToken: jwt.sign({ sub: 8 }, JWT_SECRET) } },
            {},
            (error) => calls.push(error)
        );
    } finally {
        usersRepository.getById = originalGetById;
    }

    assert.deepEqual(calls, [databaseError]);
});
