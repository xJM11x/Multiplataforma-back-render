const { pickDefined, mapArray } = require("../shared/pick.dto");
const { toUserResponseDto } = require("../user/user.mapper");

const GROUP_FIELDS = [
    "id",
    "name",
    "career_id",
    "career",
    "career_name",
    "teacher_name",
    "total_students",
    "created_at"
];

const toGroupResponseDto = (group) => pickDefined(group, GROUP_FIELDS);

const toGroupListResponseDto = (groups) =>
    mapArray(groups, toGroupResponseDto);

const toGroupStudentListResponseDto = (students) =>
    mapArray(students, toUserResponseDto);

const toGroupMembershipResponseDto = (membership) =>
    pickDefined(membership, ["group_id", "user_id", "role", "joined_at"]);

module.exports = {
    toGroupResponseDto,
    toGroupListResponseDto,
    toGroupStudentListResponseDto,
    toGroupMembershipResponseDto
};
