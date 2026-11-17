const { pickDefined } = require("../shared/pick.dto");

const toCreateUserInputDto = (body = {}) => ({
    ...pickDefined(body, [
        "plate",
        "name",
        "email",
        "password",
        "lastName",
        "role"
    ])
});

const toUpdateUserInputDto = (body = {}) => {
    const fields = pickDefined(body, [
        "name",
        "email",
        "lastName",
        "enLevel",
        "frLevel"
    ]);

    const update = {};

    if (Object.prototype.hasOwnProperty.call(fields, "name")) {
        update.name = fields.name;
    }
    if (Object.prototype.hasOwnProperty.call(fields, "email")) {
        update.email = fields.email;
    }
    if (Object.prototype.hasOwnProperty.call(fields, "lastName")) {
        update.last_name = fields.lastName;
    }
    if (Object.prototype.hasOwnProperty.call(fields, "enLevel")) {
        update.en_level = fields.enLevel;
    }
    if (Object.prototype.hasOwnProperty.call(fields, "frLevel")) {
        update.fr_level = fields.frLevel;
    }

    return update;
};

module.exports = {
    toCreateUserInputDto,
    toUpdateUserInputDto
};
