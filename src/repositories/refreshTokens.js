const pool = require('../db');

const create = async (userId, tokenHash, expiresAt) => {
    await pool.query(
        `DELETE FROM refresh_tokens
         WHERE expires_at <= NOW()
            OR revoked_at < NOW() - INTERVAL '30 days'`
    );
    await pool.query(
        `INSERT INTO refresh_tokens (token_hash, user_id, expires_at)
         VALUES ($1, $2, $3)`,
        [tokenHash, userId, expiresAt]
    );
};

const rotate = async (currentTokenHash, nextTokenHash, expiresAt) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        const result = await client.query(
            `UPDATE refresh_tokens
             SET revoked_at = NOW()
             WHERE token_hash = $1
               AND revoked_at IS NULL
               AND expires_at > NOW()
             RETURNING user_id`,
            [currentTokenHash]
        );

        if (!result.rows.length) {
            await client.query('ROLLBACK');
            return false;
        }

        await client.query(
            `DELETE FROM refresh_tokens
             WHERE expires_at <= NOW()
                OR revoked_at < NOW() - INTERVAL '30 days'`
        );
        await client.query(
            `INSERT INTO refresh_tokens (token_hash, user_id, expires_at)
             VALUES ($1, $2, $3)`,
            [nextTokenHash, result.rows[0].user_id, expiresAt]
        );
        await client.query('COMMIT');
        return true;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

const revoke = async (tokenHash) => {
    await pool.query(
        `UPDATE refresh_tokens
         SET revoked_at = NOW()
         WHERE token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash]
    );
};

module.exports = {
    create,
    rotate,
    revoke
};
