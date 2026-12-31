const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { createHash, randomUUID } = require('node:crypto');
const { BadRequestError, UnauthorizedError } = require('../utils/errors');
const { JWT_SECRET, JWT_REFRESH_SECRET } = require('../config');
const { usersRepository } = require('../repositories');
const refreshTokensRepository = require('../repositories/refreshTokens');

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const createTokenPair = (userId) => {
    const payload = { sub: userId };

    return {
        accessToken: jwt.sign(payload, JWT_SECRET, {
            expiresIn: ACCESS_TOKEN_TTL_SECONDS
        }),
        refreshToken: jwt.sign(
            { ...payload, tokenType: 'refresh', jti: randomUUID() },
            JWT_REFRESH_SECRET,
            { expiresIn: REFRESH_TOKEN_TTL_SECONDS }
        )
    };
};

const login = async (email,password) => {        
    const user = await usersRepository.getCredentialsByEmail(email);
        
    if (!user){        
        throw new BadRequestError("Invalid email or password");        
    }

    const isValidPassword = await bcrypt.compare(password,user.password);

    if (!isValidPassword){
        throw new BadRequestError("Invalid email or password");
    }

    const tokens = createTokenPair(user.id);
    await refreshTokensRepository.create(
        user.id,
        hashToken(tokens.refreshToken),
        new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)
    );

    const credentials = {
        ...tokens,
        plate: user.plate,
        name: user.name,
        lastName: user.last_name,
        email: user.email,
        globalRole: user.globalRole,
    }
    
    return credentials;
}

const refresh = async (token) => {
    if (!token) {
        throw new UnauthorizedError('Refresh token is missing');
    }

    let payload;
    try {
        payload = jwt.verify(token, JWT_REFRESH_SECRET);
    } catch {
        throw new UnauthorizedError('Refresh token is invalid or expired');
    }

    if (!payload || typeof payload !== 'object'
        || payload.tokenType !== 'refresh'
        || typeof payload.jti !== 'string'
        || !payload.sub) {
        throw new UnauthorizedError('Refresh token is invalid');
    }

    const tokens = createTokenPair(payload.sub);
    const rotated = await refreshTokensRepository.rotate(
        hashToken(token),
        hashToken(tokens.refreshToken),
        new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000)
    );

    if (!rotated) {
        throw new UnauthorizedError('Refresh token has already been used');
    }

    return tokens;
};

const logout = async (token) => {
    if (token) {
        await refreshTokensRepository.revoke(hashToken(token));
    }
};

module.exports = {
    login,
    refresh,
    logout
}