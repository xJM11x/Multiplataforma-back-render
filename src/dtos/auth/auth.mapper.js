const toAuthUserResponseDto = (user) => ({
    plate: user.plate,
    name: user.name,
    lastName: user.last_name ?? user.lastName,
    email: user.email,
    role: user.role,
    enLevel: user.en_level ?? user.enLevel,
    frLevel: user.fr_level ?? user.frLevel
});

const toAuthProfileResponseDto = (user) => ({
    name: user.name,
    lastName: user.last_name ?? user.lastName,
    email: user.email,
    role: user.role,
    enLevel: user.en_level ?? user.enLevel,
    frLevel: user.fr_level ?? user.frLevel
});

module.exports = {
    toAuthUserResponseDto,
    toAuthProfileResponseDto
};
