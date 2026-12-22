const pool = require("../db");

const getMembership = async (userId, institutionId) => {
    const result = await pool.query(
        `SELECT role
         FROM user_institutions
         WHERE user_id = $1 AND institution_id = $2 AND is_active = TRUE`,
        [userId, institutionId]
    );

    return result.rows[0];
};

const getForUser = async (userId) => {
    const result = await pool.query(
        `SELECT i.id, i.name, ui.role, ui.career_id, ui.en_level, ui.fr_level
         FROM user_institutions ui
         JOIN institutions i ON i.id = ui.institution_id
         WHERE ui.user_id = $1 AND ui.is_active = TRUE
         ORDER BY i.name ASC, i.id ASC`,
        [userId]
    );

    return result.rows;
};

module.exports = { getMembership, getForUser };
