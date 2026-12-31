const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_REFRESH_SECRET } = require("../config");
const refreshTokensRepository = require("../repositories/refreshTokens");
const authService = require("./auth");

const hashToken = (token) =>
    createHash("sha256").update(token).digest("hex");

test("refresh rotates the persisted token and returns a short-lived access token", async () => {
    const originalRotate = refreshTokensRepository.rotate;
    const currentToken = jwt.sign(
        { sub: 42, tokenType: "refresh", jti: "current" },
        JWT_REFRESH_SECRET,
        { expiresIn: 600 }
    );
    let rotation;
    refreshTokensRepository.rotate = async (...args) => {
        rotation = args;
        return true;
    };

    try {
        const tokens = await authService.refresh(currentToken);
        const accessPayload = jwt.verify(tokens.accessToken, JWT_SECRET);
        const refreshPayload = jwt.verify(tokens.refreshToken, JWT_REFRESH_SECRET);

        assert.equal(rotation[0], hashToken(currentToken));
        assert.equal(rotation[1], hashToken(tokens.refreshToken));
        assert.ok(rotation[2] instanceof Date);
        assert.equal(accessPayload.sub, 42);
        assert.ok(accessPayload.exp - accessPayload.iat <= 15 * 60);
        assert.equal(refreshPayload.tokenType, "refresh");
        assert.ok(refreshPayload.jti);
    } finally {
        refreshTokensRepository.rotate = originalRotate;
    }
});

test("refresh rejects missing, wrong-purpose, and already-used tokens", async () => {
    const originalRotate = refreshTokensRepository.rotate;
    let rotateCalls = 0;
    refreshTokensRepository.rotate = async () => {
        rotateCalls += 1;
        return false;
    };

    try {
        await assert.rejects(authService.refresh(), { statusCode: 401 });

        const accessToken = jwt.sign({ sub: 42 }, JWT_REFRESH_SECRET);
        await assert.rejects(authService.refresh(accessToken), { statusCode: 401 });

        const tokenWithoutId = jwt.sign(
            { sub: 42, tokenType: "refresh" },
            JWT_REFRESH_SECRET
        );
        await assert.rejects(authService.refresh(tokenWithoutId), { statusCode: 401 });

        const expiredToken = jwt.sign(
            { sub: 42, tokenType: "refresh", jti: "expired" },
            JWT_REFRESH_SECRET,
            { expiresIn: -1 }
        );
        await assert.rejects(authService.refresh(expiredToken), { statusCode: 401 });

        const usedToken = jwt.sign(
            { sub: 42, tokenType: "refresh", jti: "used" },
            JWT_REFRESH_SECRET,
            { expiresIn: 600 }
        );
        await assert.rejects(authService.refresh(usedToken), { statusCode: 401 });
        assert.equal(rotateCalls, 1);
    } finally {
        refreshTokensRepository.rotate = originalRotate;
    }
});

test("logout revokes only the hash of the refresh token", async () => {
    const originalRevoke = refreshTokensRepository.revoke;
    const token = jwt.sign(
        { sub: 42, tokenType: "refresh" },
        JWT_REFRESH_SECRET,
        { expiresIn: 600 }
    );
    let revokedHash;
    refreshTokensRepository.revoke = async (tokenHash) => {
        revokedHash = tokenHash;
    };

    try {
        await authService.logout(token);
        assert.equal(revokedHash, hashToken(token));
        assert.notEqual(revokedHash, token);
    } finally {
        refreshTokensRepository.revoke = originalRevoke;
    }
});
