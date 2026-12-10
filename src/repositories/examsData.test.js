const test = require("node:test");
const assert = require("node:assert/strict");

const pool = require("../db");
const examsDataRepository = require("./examsData");

test("student level query restricts scope and uses authenticated identity as parameters", async () => {
    const originalQuery = pool.query;
    let captured;

    pool.query = async (query, values) => {
        captured = { query, values };
        return {
            rows: [{ scope: "group", group_id: 9, language: "en", level: "A1", level_count: 10 }]
        };
    };

    try {
        const result = await examsDataRepository.getStudentLevels(12, "teacher", 9);

        assert.deepEqual(result, {
            summaries: [{
                scope: "group",
                group_id: 9,
                language: "en",
                level: "A1",
                level_count: 10
            }]
        });
    } finally {
        pool.query = originalQuery;
    }

    assert.deepEqual(captured.values, [12, "teacher", 9, null]);
    assert.match(captured.query, /gu_teacher\.user_id = \$1/);
    assert.match(captured.query, /gu_teacher\.role = 'teacher'/);
    assert.match(captured.query, /u\.is_active = TRUE/);
    assert.match(captured.query, /u\.role = 'student'/);
    assert.match(captured.query, /u\.en_level/);
    assert.match(captured.query, /u\.fr_level/);
    assert.match(
        captured.query,
        /\$3::INTEGER IS NULL\s+AND \$4::INTEGER IS NOT NULL\s+AND u\.career_id = \$4/
    );
});

test("teacher group ownership check is parameterized", async () => {
    const originalQuery = pool.query;
    let captured;

    pool.query = async (query, values) => {
        captured = { query, values };
        return { rows: [{ is_teacher: true }] };
    };

    try {
        assert.equal(await examsDataRepository.isTeacherOfGroup(12, 9), true);
    } finally {
        pool.query = originalQuery;
    }

    assert.deepEqual(captured.values, [12, 9]);
    assert.match(captured.query, /role = 'teacher'/);
});

test("group-career relationship check is parameterized", async () => {
    const originalQuery = pool.query;
    let captured;

    pool.query = async (query, values) => {
        captured = { query, values };
        return { rows: [{ belongs_to_career: true }] };
    };

    try {
        assert.equal(await examsDataRepository.isGroupInCareer(9, 4), true);
    } finally {
        pool.query = originalQuery;
    }

    assert.deepEqual(captured.values, [9, 4]);
    assert.match(captured.query, /career_id = \$2/);
});
