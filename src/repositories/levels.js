const pool = require("../db");

const getAll = async () => {
    const resultFrench = await pool.query(
        `SELECT id, level, language, min_percentage, max_percentage, sort_order
         FROM cefr_levels WHERE language = 'fr' ORDER BY sort_order`
    );

    const resultEnglish = await pool.query(
        `SELECT id, level, language, min_percentage, max_percentage, sort_order
         FROM cefr_levels WHERE language = 'en' ORDER BY sort_order`
    );

    return {
        french: resultFrench.rows,
        english: resultEnglish.rows
    };
};

const editLevels = async (type, levelsData) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        for (const level of levelsData) {
            await client.query(
                `
                INSERT INTO cefr_levels (
                    level,
                    language,
                    min_percentage,
                    max_percentage,
                    sort_order
                )
                VALUES ($1, $2, $3, $4, $5)

                ON CONFLICT (level, language)
                DO UPDATE SET
                    min_percentage = EXCLUDED.min_percentage,
                    max_percentage = EXCLUDED.max_percentage,
                    sort_order = EXCLUDED.sort_order
                `,
                [
                    level.level,
                    type,
                    level.min_percentage,
                    level.max_percentage,
                    level.sort_order
                ]
            );
        }

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


module.exports = {    
    getAll,
    editLevels
};