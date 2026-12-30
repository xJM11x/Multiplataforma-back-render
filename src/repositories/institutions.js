const pool = require("../db");

const getMembership = async (userId, institutionId) => {
    const result = await pool.query(
        `SELECT ui.role
         FROM user_institutions ui
         JOIN institutions i ON i.id = ui.institution_id
         WHERE ui.user_id = $1 AND ui.institution_id = $2
           AND ui.is_active = TRUE AND i.is_active = TRUE`,
        [userId, institutionId]
    );

    return result.rows[0];
};

const getForUser = async (userId) => {
    const result = await pool.query(
        `SELECT i.id, i.name,
                CASE WHEN global_role.role = 'super_admin'
                     THEN 'admin' ELSE ui.role END AS role,
                CASE WHEN global_role.role = 'super_admin'
                     THEN NULL ELSE ui.career_id END AS career_id,
                CASE WHEN global_role.role = 'super_admin'
                     THEN NULL ELSE ui.en_level END AS en_level,
                CASE WHEN global_role.role = 'super_admin'
                     THEN NULL ELSE ui.fr_level END AS fr_level
         FROM institutions i
         LEFT JOIN user_institutions ui
           ON ui.institution_id = i.id
          AND ui.user_id = $1
          AND ui.is_active = TRUE
         LEFT JOIN LATERAL (
             SELECT ugr.role
             FROM user_global_roles ugr
             WHERE ugr.user_id = $1 AND ugr.role = 'super_admin'
             LIMIT 1
         ) global_role ON TRUE
         WHERE i.is_active = TRUE
           AND (ui.user_id IS NOT NULL OR global_role.role IS NOT NULL)
         ORDER BY i.name ASC, i.id ASC`,
        [userId]
    );

    return result.rows;
};

const getGlobalRole = async (userId) => {
    const result = await pool.query(
        `SELECT role
         FROM user_global_roles
         WHERE user_id = $1
         ORDER BY role
         LIMIT 1`,
        [userId]
    );

    return result.rows[0]?.role ?? null;
};

const getById = async (institutionId) => {
    const result = await pool.query(
        `SELECT id, slug, name, is_active, created_at
         FROM institutions
         WHERE id = $1 AND is_active = TRUE`,
        [institutionId]
    );

    return result.rows[0];
};

const getAll = async () => {
    const result = await pool.query(
        `SELECT id, slug, name, is_active, created_at
         FROM institutions
         ORDER BY name ASC, id ASC`
    );

    return result.rows;
};

const create = async ({ slug, name }) => {
    const result = await pool.query(
        `INSERT INTO institutions (slug, name)
         VALUES ($1, $2)
         RETURNING id, slug, name, is_active, created_at`,
        [slug, name]
    );

    return result.rows[0];
};

const update = async (institutionId, { slug, name }) => {
    const result = await pool.query(
        `UPDATE institutions
         SET slug = COALESCE($2, slug),
             name = COALESCE($3, name)
         WHERE id = $1 AND is_active = TRUE
         RETURNING id, slug, name, is_active, created_at`,
        [institutionId, slug ?? null, name ?? null]
    );

    return result.rows[0];
};

const deactivate = async (institutionId) => {
    const result = await pool.query(
        `UPDATE institutions
         SET is_active = FALSE
         WHERE id = $1 AND is_active = TRUE
         RETURNING id, slug, name, is_active, created_at`,
        [institutionId]
    );

    return result.rows[0];
};

module.exports = {
    getMembership,
    getForUser,
    getGlobalRole,
    getById,
    getAll,
    create,
    update,
    deactivate
};
