const test = require("node:test");
const assert = require("node:assert/strict");

const pool = require("../db");
const usersRepository = require("./users");

test("profile lookup explicitly excludes password credentials", async () => {
    const originalQuery = pool.query;
    let capturedQuery;
    let capturedValues;

    pool.query = async (query, values) => {
        capturedQuery = query;
        capturedValues = values;
        return { rows: [{ id: 8, role: "student" }] };
    };

    try {
        await usersRepository.getById(8);
    } finally {
        pool.query = originalQuery;
    }

    assert.match(capturedQuery, /SELECT[\s\S]*FROM users WHERE id = \$1/);
    assert.doesNotMatch(capturedQuery, /password|\*/i);
    assert.deepEqual(capturedValues, [8]);
});

test("credential lookup selects password only for authentication", async () => {
    const originalQuery = pool.query;
    let capturedQuery;
    let capturedValues;

    pool.query = async (query, values) => {
        capturedQuery = query;
        capturedValues = values;
        return { rows: [{ id: 8, password: "hash" }] };
    };

    try {
        await usersRepository.getCredentialsByEmail("student@example.test");
    } finally {
        pool.query = originalQuery;
    }

    assert.match(capturedQuery, /password FROM users WHERE email = \$1/);
    assert.doesNotMatch(capturedQuery, /\*/);
    assert.deepEqual(capturedValues, ["student@example.test"]);
});
