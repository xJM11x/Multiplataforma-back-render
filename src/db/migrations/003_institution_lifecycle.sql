BEGIN;

ALTER TABLE institutions
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS institutions_is_active_name_idx
    ON institutions (is_active, name);

COMMIT;
