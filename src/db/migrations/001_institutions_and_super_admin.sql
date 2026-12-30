BEGIN;

CREATE TABLE IF NOT EXISTS institutions (
    id BIGSERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO institutions (slug, name)
VALUES ('initial-institution', 'Institución inicial')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS user_institutions (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institution_id BIGINT NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
    career_id INTEGER,
    en_level TEXT,
    fr_level TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, institution_id),
    UNIQUE (institution_id, user_id)
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS global_role TEXT;
ALTER TABLE users ADD CONSTRAINT users_global_role_check
    CHECK (global_role IS NULL OR global_role = 'super_admin');

ALTER TABLE careers ADD COLUMN IF NOT EXISTS institution_id BIGINT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS institution_id BIGINT;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS institution_id BIGINT;
ALTER TABLE group_exams ADD COLUMN IF NOT EXISTS institution_id BIGINT;

UPDATE careers
SET institution_id = (SELECT id FROM institutions WHERE slug = 'initial-institution')
WHERE institution_id IS NULL;

UPDATE groups
SET institution_id = (SELECT id FROM institutions WHERE slug = 'initial-institution')
WHERE institution_id IS NULL;

UPDATE exams
SET institution_id = (SELECT id FROM institutions WHERE slug = 'initial-institution')
WHERE institution_id IS NULL;

UPDATE group_exams
SET institution_id = (SELECT id FROM institutions WHERE slug = 'initial-institution')
WHERE institution_id IS NULL;

INSERT INTO user_institutions (user_id, institution_id, role)
SELECT u.id,
       (SELECT id FROM institutions WHERE slug = 'initial-institution'),
       u.role::TEXT
FROM users u
WHERE u.role::TEXT IN ('student', 'teacher', 'admin')
ON CONFLICT (user_id, institution_id) DO NOTHING;

UPDATE user_institutions ui
SET career_id = u.career_id
FROM users u
WHERE u.id = ui.user_id
  AND ui.institution_id = (SELECT id FROM institutions WHERE slug = 'initial-institution')
  AND ui.career_id IS NULL;

UPDATE user_institutions ui
SET en_level = u.en_level,
    fr_level = u.fr_level,
    is_active = u.is_active
FROM users u
WHERE u.id = ui.user_id
  AND ui.institution_id = (SELECT id FROM institutions WHERE slug = 'initial-institution')
  AND ui.en_level IS NULL
  AND ui.fr_level IS NULL;

ALTER TABLE group_users ADD COLUMN IF NOT EXISTS institution_id BIGINT;
UPDATE group_users gu
SET institution_id = g.institution_id
FROM groups g
WHERE g.id = gu.group_id
  AND gu.institution_id IS NULL;

ALTER TABLE careers ALTER COLUMN institution_id SET NOT NULL;
ALTER TABLE groups ALTER COLUMN institution_id SET NOT NULL;
ALTER TABLE exams ALTER COLUMN institution_id SET NOT NULL;
ALTER TABLE group_exams ALTER COLUMN institution_id SET NOT NULL;
ALTER TABLE group_users ALTER COLUMN institution_id SET NOT NULL;

ALTER TABLE careers ADD CONSTRAINT careers_id_institution_unique
    UNIQUE (id, institution_id);
ALTER TABLE groups ADD CONSTRAINT groups_id_institution_unique
    UNIQUE (id, institution_id);
ALTER TABLE exams ADD CONSTRAINT exams_id_institution_unique
    UNIQUE (id, institution_id);

DO $$
DECLARE
    unique_constraint RECORD;
BEGIN
    FOR unique_constraint IN
        SELECT conname, conrelid::regclass AS table_name
        FROM pg_constraint
        WHERE contype = 'u'
          AND conrelid IN ('careers'::regclass, 'groups'::regclass)
          AND pg_get_constraintdef(oid) = 'UNIQUE (name)'
    LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I',
            unique_constraint.table_name, unique_constraint.conname);
    END LOOP;
END $$;

ALTER TABLE careers ADD CONSTRAINT careers_name_institution_unique
    UNIQUE (name, institution_id);
ALTER TABLE groups ADD CONSTRAINT groups_name_institution_unique
    UNIQUE (name, institution_id);

ALTER TABLE careers ADD CONSTRAINT careers_institution_fk
    FOREIGN KEY (institution_id) REFERENCES institutions(id);
ALTER TABLE groups ADD CONSTRAINT groups_institution_fk
    FOREIGN KEY (institution_id) REFERENCES institutions(id);
ALTER TABLE groups ADD CONSTRAINT groups_career_institution_fk
    FOREIGN KEY (career_id, institution_id)
    REFERENCES careers(id, institution_id);
ALTER TABLE exams ADD CONSTRAINT exams_institution_fk
    FOREIGN KEY (institution_id) REFERENCES institutions(id);
ALTER TABLE exams ADD CONSTRAINT exams_teacher_institution_fk
    FOREIGN KEY (teacher_id, institution_id)
    REFERENCES user_institutions(user_id, institution_id);
ALTER TABLE group_exams ADD CONSTRAINT group_exams_institution_fk
    FOREIGN KEY (institution_id) REFERENCES institutions(id);

ALTER TABLE group_exams ADD CONSTRAINT group_exams_exam_institution_fk
    FOREIGN KEY (exam_id, institution_id)
    REFERENCES exams(id, institution_id);
ALTER TABLE group_exams ADD CONSTRAINT group_exams_group_institution_fk
    FOREIGN KEY (group_id, institution_id)
    REFERENCES groups(id, institution_id);
ALTER TABLE group_exams ADD CONSTRAINT group_exams_career_institution_fk
    FOREIGN KEY (career_id, institution_id)
    REFERENCES careers(id, institution_id);
ALTER TABLE group_exams ADD CONSTRAINT group_exams_student_institution_fk
    FOREIGN KEY (user_id, institution_id)
    REFERENCES user_institutions(user_id, institution_id);
ALTER TABLE user_institutions ADD CONSTRAINT user_institutions_career_institution_fk
    FOREIGN KEY (career_id, institution_id)
    REFERENCES careers(id, institution_id);
ALTER TABLE group_users ADD CONSTRAINT group_users_group_institution_fk
    FOREIGN KEY (group_id, institution_id)
    REFERENCES groups(id, institution_id);
ALTER TABLE group_users ADD CONSTRAINT group_users_user_institution_fk
    FOREIGN KEY (user_id, institution_id)
    REFERENCES user_institutions(user_id, institution_id);

CREATE INDEX IF NOT EXISTS user_institutions_institution_role_idx
    ON user_institutions (institution_id, role, user_id);
CREATE INDEX IF NOT EXISTS group_exams_institution_id_idx
    ON group_exams (institution_id, id);

COMMIT;
