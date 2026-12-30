BEGIN;

CREATE TABLE user_invitations (
    id BIGSERIAL PRIMARY KEY,
    token_hash CHAR(64) NOT NULL UNIQUE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    plate TEXT,
    institution_id BIGINT REFERENCES institutions(id) ON DELETE CASCADE,
    role TEXT CHECK (role IN ('student', 'teacher', 'admin')),
    global_role TEXT CHECK (global_role IS NULL OR global_role = 'super_admin'),
    career_id INTEGER,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (global_role = 'super_admin'
            AND institution_id IS NULL
            AND role IS NULL
            AND career_id IS NULL)
        OR
        (global_role IS NULL
            AND institution_id IS NOT NULL
            AND role IS NOT NULL
            AND (role = 'student' OR career_id IS NULL))
    ),
    FOREIGN KEY (career_id, institution_id)
        REFERENCES careers(id, institution_id)
);

CREATE UNIQUE INDEX user_invitations_pending_email_unique
    ON user_invitations (LOWER(email))
    WHERE accepted_at IS NULL;

COMMIT;
