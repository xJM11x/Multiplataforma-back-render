const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "unassigned"];

const createLevelCounts = () =>
    Object.fromEntries(LEVELS.map((level) => [level, 0]));

const incrementLevelCount = (counts, level, count) => {
    const key = level ?? "unassigned";
    if (Object.prototype.hasOwnProperty.call(counts, key)) {
        counts[key] = count;
    }
};

const toStudentLevelsResponseDto = (result) => {
    const summary = {
        studentCount: 0,
        english: createLevelCounts(),
        french: createLevelCounts()
    };
    const groups = new Map();

    for (const row of result?.summaries ?? []) {
        const target = row.scope === "total"
            ? summary
            : groups.get(row.group_id) ?? {
                groupId: row.group_id,
                groupName: row.group_name,
                careerId: row.career_id,
                careerName: row.career_name,
                studentCount: row.student_count,
                english: createLevelCounts(),
                french: createLevelCounts()
            };

        if (row.scope === "total") {
            summary.studentCount = row.student_count;
        } else if (!groups.has(row.group_id)) {
            groups.set(row.group_id, target);
        }

        const languageCounts = row.language === "en"
            ? target.english
            : target.french;
        incrementLevelCount(languageCounts, row.level, row.level_count);
    }

    return {
        success: true,
        summary,
        groupBreakdown: [...groups.values()].sort(
            (left, right) => left.groupName.localeCompare(right.groupName)
        )
    };
};

module.exports = { toStudentLevelsResponseDto };
