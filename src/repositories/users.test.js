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

    assert.match(capturedQuery, /SELECT[\s\S]*FROM users u WHERE u\.id = \$1/);
    assert.doesNotMatch(capturedQuery, /password|\*/i);
    assert.match(capturedQuery, /FROM user_global_roles/);
    assert.doesNotMatch(capturedQuery, /u\.(role|career_id|global_role|en_level|fr_level)\b/);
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

    assert.match(capturedQuery, /u\.password\s+FROM users u WHERE u\.email = \$1/);
    assert.match(capturedQuery, /FROM user_global_roles/);
    assert.doesNotMatch(capturedQuery, /\*/);
    assert.deepEqual(capturedValues, ["student@example.test"]);
});

test("institutional user profile reads role and levels from its membership", async () => {
    const originalQuery = pool.query;
    let capturedQuery;
    let capturedValues;

    pool.query = async (query, values) => {
        capturedQuery = query;
        capturedValues = values;
        return { rows: [{ id: 5 }] };
    };

    try {
        await usersRepository.getById(5, 12);
    } finally {
        pool.query = originalQuery;
    }

    assert.match(capturedQuery, /ui\.role/);
    assert.match(capturedQuery, /ui\.career_id/);
    assert.match(capturedQuery, /ui\.en_level/);
    assert.doesNotMatch(capturedQuery, /u\.(role|career_id|global_role|en_level|fr_level)\b/);
    assert.deepEqual(capturedValues, [5, 12, null]);
});

test("teacher profile lookup is limited to the teacher or their own group's students", async () => {
    const originalQuery = pool.query;
    let capturedQuery;
    let capturedValues;

    pool.query = async (query, values) => {
        capturedQuery = query;
        capturedValues = values;
        return { rows: [] };
    };

    try {
        await usersRepository.getById(5, 12, 21);
    } finally {
        pool.query = originalQuery;
    }

    assert.match(capturedQuery, /u\.id = \$3/);
    assert.match(capturedQuery, /JOIN group_users teacher_group/);
    assert.match(capturedQuery, /teacher_group\.user_id = \$3/);
    assert.deepEqual(capturedValues, [5, 12, 21]);
});

test("role lookup filters active memberships in the selected institution", async () => {
    const originalQuery = pool.query;
    let capturedQuery;
    let capturedValues;

    pool.query = async (query, values) => {
        capturedQuery = query;
        capturedValues = values;
        return { rows: [] };
    };

    try {
        await usersRepository.getAllByRole("teacher", 12);
    } finally {
        pool.query = originalQuery;
    }

    assert.match(capturedQuery, /WHERE EXISTS/);
    assert.match(capturedQuery, /ui\.institution_id = \$2/);
    assert.match(capturedQuery, /ui\.is_active = TRUE/);
    assert.deepEqual(capturedValues, ["teacher", 12]);
});

test("user level changes update only the selected institution membership", async () => {
    const originalQuery = pool.query;
    let capturedQuery;
    let capturedValues;

    pool.query = async (query, values) => {
        capturedQuery = query;
        capturedValues = values;
        return { rows: [{ id: 5, en_level: "B1" }] };
    };

    try {
        await usersRepository.update(5, { en_level: "B1" }, 12);
    } finally {
        pool.query = originalQuery;
    }

    assert.match(capturedQuery, /UPDATE user_institutions/);
    assert.match(capturedQuery, /institution_id = \$2/);
    assert.deepEqual(capturedValues, [5, 12, null, null, null, "B1", null, false, null, null]);
});
