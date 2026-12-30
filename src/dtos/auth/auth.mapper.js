const toAuthUserResponseDto = (user) => ({
    ...(user.plate !== undefined ? { plate: user.plate } : {}),
    name: user.name,
    lastName: user.last_name ?? user.lastName,
    email: user.email,
    ...(user.role ? { role: user.role } : {}),
    ...(user.globalRole
        ? { globalRole: user.globalRole }
        : {}),
    ...((user.en_level ?? user.enLevel) !== undefined
        ? { enLevel: user.en_level ?? user.enLevel }
        : {}),
    ...((user.fr_level ?? user.frLevel) !== undefined
        ? { frLevel: user.fr_level ?? user.frLevel }
        : {})
});

const toAuthProfileResponseDto = (user) => ({
    name: user.name,
    lastName: user.last_name ?? user.lastName,
    email: user.email,
    ...(user.role ? { role: user.role } : {}),
    ...(user.globalRole
        ? { globalRole: user.globalRole }
        : {}),
    ...((user.en_level ?? user.enLevel) !== undefined
        ? { enLevel: user.en_level ?? user.enLevel }
        : {}),
    ...((user.fr_level ?? user.frLevel) !== undefined
        ? { frLevel: user.fr_level ?? user.frLevel }
        : {})
});

module.exports = {
    toAuthUserResponseDto,
    toAuthProfileResponseDto
};
