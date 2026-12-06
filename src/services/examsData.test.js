const test = require("node:test");
const assert = require("node:assert/strict");

const { examsDataRepository } = require("../repositories");
const { examsDataService } = require("./index");

test("teacher cannot select a career or combine group and career filters", async () => {
    await assert.rejects(
        examsDataService.getStudentLevels(12, "teacher", { careerId: 4 }),
        { statusCode: 403 }
    );
    await assert.rejects(
        examsDataService.getStudentLevels(12, "admin", { groupId: 9, careerId: 4 }),
        { statusCode: 400 }
    );
});

test("teacher group filter is checked against the authenticated teacher", async () => {
    const originalOwnershipCheck = examsDataRepository.isTeacherOfGroup;
    const originalGetStudentLevels = examsDataRepository.getStudentLevels;
    const calls = [];

    examsDataRepository.isTeacherOfGroup = async (teacherId, groupId) => {
        calls.push(["ownership", teacherId, groupId]);
        return false;
    };
    examsDataRepository.getStudentLevels = async () => {
        calls.push(["data"]);
    };

    try {
        await assert.rejects(
            examsDataService.getStudentLevels(12, "teacher", { groupId: 9 }),
            { statusCode: 403 }
        );
    } finally {
        examsDataRepository.isTeacherOfGroup = originalOwnershipCheck;
        examsDataRepository.getStudentLevels = originalGetStudentLevels;
    }

    assert.deepEqual(calls, [["ownership", 12, 9]]);
});
