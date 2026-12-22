BEGIN;

CREATE TABLE IF NOT EXISTS user_global_roles (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('super_admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role)
);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM users
        WHERE global_role IS NOT NULL
          AND global_role <> 'super_admin'
    ) THEN
        RAISE EXCEPTION
            'Found an unsupported global_role; review it before migrating';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM users u
        WHERE u.role IS NULL
           OR u.role::TEXT NOT IN ('student', 'teacher', 'admin')
    ) THEN
        RAISE EXCEPTION
            'Found an unsupported users.role; review it before migrating';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM users u
        WHERE u.role::TEXT IN ('student', 'teacher', 'admin')
          AND NOT EXISTS (
              SELECT 1
              FROM user_institutions ui
              WHERE ui.user_id = u.id
          )
    ) THEN
        RAISE EXCEPTION
            'Found users with a legacy role but no institution membership';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM users u
        JOIN institutions i ON i.slug = 'initial-institution'
        WHERE u.career_id IS NOT NULL
          AND NOT EXISTS (
              SELECT 1
              FROM user_institutions ui
              WHERE ui.user_id = u.id
                AND ui.institution_id = i.id
                AND ui.career_id = u.career_id
          )
    ) THEN
        RAISE EXCEPTION
            'Found user careers that were not copied to the initial institution';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM users u
        JOIN institutions i ON i.slug = 'initial-institution'
        WHERE (u.en_level IS NOT NULL OR u.fr_level IS NOT NULL)
          AND NOT EXISTS (
              SELECT 1
              FROM user_institutions ui
              WHERE ui.user_id = u.id
                AND ui.institution_id = i.id
                AND ui.en_level IS NOT DISTINCT FROM u.en_level
                AND ui.fr_level IS NOT DISTINCT FROM u.fr_level
          )
    ) THEN
        RAISE EXCEPTION
            'Found user proficiency levels that were not copied to the initial institution';
    END IF;
END $$;

INSERT INTO user_global_roles (user_id, role)
SELECT id, global_role
FROM users
WHERE global_role = 'super_admin'
ON CONFLICT (user_id, role) DO NOTHING;

ALTER TABLE users
    DROP COLUMN role,
    DROP COLUMN career_id,
    DROP COLUMN global_role,
    DROP COLUMN en_level,
    DROP COLUMN fr_level;

COMMIT;
