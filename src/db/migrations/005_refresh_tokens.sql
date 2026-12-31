BEGIN;

CREATE TABLE refresh_tokens (
    token_hash CHAR(64) PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (token_hash ~ '^[a-f0-9]{64}$')
);

CREATE INDEX refresh_tokens_expires_at_idx
    ON refresh_tokens (expires_at);

CREATE INDEX refresh_tokens_revoked_at_idx
    ON refresh_tokens (revoked_at)
    WHERE revoked_at IS NOT NULL;

COMMIT;
