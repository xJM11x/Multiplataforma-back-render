const { pickDefined, mapArray } = require("../shared/pick.dto");

const USER_FIELDS = [
    "id",
    "plate",
    "name",
    "last_name",
    "lastName",
    "email",
    "role",
    "globalRole",
    "career_id",
    "careerId",
    "is_active",
    "en_level",
    "fr_level",
    "created_at",
    "teachers",
    "groups",
    "total_students",
    "full_name"
];

const toUserResponseDto = (user) => {
    const dto = pickDefined(user, USER_FIELDS);

    if (dto && Object.prototype.hasOwnProperty.call(dto, "teachers")) {
        dto.teachers = mapArray(dto.teachers, (teacher) =>
            pickDefined(teacher, ["teacher_id", "name", "last_name"])
        );
    }

    if (dto && Object.prototype.hasOwnProperty.call(dto, "groups")) {
        dto.groups = mapArray(dto.groups, (group) =>
            pickDefined(group, ["group_id", "group_name"])
        );
    }

    return dto;
};

const toUserListResponseDto = (users) =>
    mapArray(users, toUserResponseDto);

module.exports = {
    toUserResponseDto,
    toUserListResponseDto
};
