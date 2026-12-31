const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../db");
const refreshTokensRepository = require("./refreshTokens");

test("refresh token rotation atomically revokes the old token and stores its replacement", async () => {
    const originalConnect = pool.connect;
    const statements = [];
    let released = false;
    pool.connect = async () => ({
        query: async (query, values) => {
            statements.push({ query, values });
            if (query.includes("UPDATE refresh_tokens")) {
                return { rows: [{ user_id: 19 }] };
            }
            return { rows: [] };
        },
        release: () => {
            released = true;
        }
    });

    try {
        const expiresAt = new Date("2027-01-01T00:00:00.000Z");
        const rotated = await refreshTokensRepository.rotate(
            "a".repeat(64),
            "b".repeat(64),
            expiresAt
        );

        assert.equal(rotated, true);
        assert.deepEqual(
            statements.map(({ query }) => query.trim().split(/\s+/)[0]),
            ["BEGIN", "UPDATE", "DELETE", "INSERT", "COMMIT"]
        );
        assert.deepEqual(statements[3].values, ["b".repeat(64), 19, expiresAt]);
        assert.equal(released, true);
    } finally {
        pool.connect = originalConnect;
    }
});

test("refresh token rotation rejects a revoked token without inserting a replacement", async () => {
    const originalConnect = pool.connect;
    const statements = [];
    let released = false;
    pool.connect = async () => ({
        query: async (query) => {
            statements.push(query);
            return { rows: [] };
        },
        release: () => {
            released = true;
        }
    });

    try {
        const rotated = await refreshTokensRepository.rotate(
            "a".repeat(64),
            "b".repeat(64),
            new Date()
        );

        assert.equal(rotated, false);
        assert.equal(statements.some((query) => query.includes("INSERT INTO")), false);
        assert.equal(statements.at(-1), "ROLLBACK");
        assert.equal(released, true);
    } finally {
        pool.connect = originalConnect;
    }
});
