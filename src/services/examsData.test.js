const test = require("node:test");
const assert = require("node:assert/strict");

const { examsDataRepository } = require("../repositories");
const { examsDataService } = require("./index");
const pool = require("../db");

test("assigned exams for teachers are limited to group assignments in their institution", async () => {
    const originalQuery = pool.query;
    const queries = [];

    pool.query = async (query, values) => {
        queries.push({ query, values });
        return query.includes("COUNT(*)")
            ? { rows: [{ total_items: 0 }] }
            : { rows: [] };
    };

    try {
        await examsDataRepository.getAssignedExams(
            12,
            "teacher",
            10,
            1,
            "name",
            null,
            "",
            false,
            3
        );
    } finally {
        pool.query = originalQuery;
    }

    assert.equal(queries.length, 2);
    for (const { query, values } of queries) {
        assert.match(query, /ge\.assignment_type = 'group'/);
        assert.match(query, /gu\.user_id = \$1/);
        assert.match(query, /gu\.role = 'teacher'/);
        assert.match(query, /gu\.institution_id = \$3/);
        assert.doesNotMatch(query, /e\.teacher_id = \$1/);
        assert.deepEqual(values.slice(0, 3), [12, "teacher", 3]);
    }
});

test("teacher cannot select a career and mismatched group-career filters are rejected", async () => {
    await assert.rejects(
        examsDataService.getStudentLevels(12, "teacher", { careerId: 4 }, 3),
        { statusCode: 403 }
    );

    const originalIsGroupInCareer = examsDataRepository.isGroupInCareer;
    examsDataRepository.isGroupInCareer = async () => false;

    try {
        await assert.rejects(
            examsDataService.getStudentLevels(12, "admin", { groupId: 9, careerId: 4 }, 3),
            { statusCode: 400 }
        );
    } finally {
        examsDataRepository.isGroupInCareer = originalIsGroupInCareer;
    }
});

test("admin can combine group and career filters when the group belongs to the career", async () => {
    const originalIsGroupInCareer = examsDataRepository.isGroupInCareer;
    const originalGetStudentLevels = examsDataRepository.getStudentLevels;
    const calls = [];

    examsDataRepository.isGroupInCareer = async (groupId, careerId, institutionId) => {
        calls.push(["belongs", groupId, careerId, institutionId]);
        return true;
    };
    examsDataRepository.getStudentLevels = async (...args) => {
        calls.push(["levels", ...args]);
    };

    try {
        await examsDataService.getStudentLevels(12, "admin", { groupId: 9, careerId: 4 }, 3);
    } finally {
        examsDataRepository.isGroupInCareer = originalIsGroupInCareer;
        examsDataRepository.getStudentLevels = originalGetStudentLevels;
    }

    assert.deepEqual(calls, [
        ["belongs", 9, 4, 3],
        ["levels", 12, "admin", 9, 4, 3]
    ]);
});

test("teacher group filter is checked against the authenticated teacher", async () => {
    const originalOwnershipCheck = examsDataRepository.isTeacherOfGroup;
    const originalGetStudentLevels = examsDataRepository.getStudentLevels;
    const calls = [];

    examsDataRepository.isTeacherOfGroup = async (teacherId, groupId, institutionId) => {
        calls.push(["ownership", teacherId, groupId, institutionId]);
        return false;
    };
    examsDataRepository.getStudentLevels = async () => {
        calls.push(["data"]);
    };

    try {
        await assert.rejects(
            examsDataService.getStudentLevels(12, "teacher", { groupId: 9 }, 3),
            { statusCode: 403 }
        );
    } finally {
        examsDataRepository.isTeacherOfGroup = originalOwnershipCheck;
        examsDataRepository.getStudentLevels = originalGetStudentLevels;
    }

    assert.deepEqual(calls, [["ownership", 12, 9, 3]]);
});
