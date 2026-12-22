const test = require("node:test");
const assert = require("node:assert/strict");

const { examsDataRepository } = require("../repositories");
const { examsDataService } = require("./index");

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
