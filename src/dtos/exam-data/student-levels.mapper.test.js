const test = require("node:test");
const assert = require("node:assert/strict");

const { toStudentLevelsResponseDto } = require("./student-levels.mapper");

test("student level response exposes only aggregate counts by level and group", () => {
    const response = toStudentLevelsResponseDto({
        summaries: [
            {
                scope: "total",
                student_count: 10,
                language: "en",
                level: "A1",
                level_count: 10
            },
            {
                scope: "total",
                student_count: 10,
                language: "fr",
                level: null,
                level_count: 10
            },
            {
                scope: "group",
                group_id: 1,
                group_name: "Group 1",
                career_id: 2,
                career_name: "Engineering",
                student_count: 10,
                language: "en",
                level: "A1",
                level_count: 10
            },
            {
                scope: "group",
                group_id: 1,
                group_name: "Group 1",
                career_id: 2,
                career_name: "Engineering",
                student_count: 10,
                language: "fr",
                level: null,
                level_count: 10
            }
        ]
    });

    assert.deepEqual(response, {
        success: true,
        summary: {
            studentCount: 10,
            english: {
                A1: 10, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0, unassigned: 0
            },
            french: {
                A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0, unassigned: 10
            }
        },
        groupBreakdown: [{
            groupId: 1,
            groupName: "Group 1",
            careerId: 2,
            careerName: "Engineering",
            studentCount: 10,
            english: {
                A1: 10, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0, unassigned: 0
            },
            french: {
                A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0, unassigned: 10
            }
        }]
    });

    assert.equal(Object.hasOwn(response, "data"), false);
});
