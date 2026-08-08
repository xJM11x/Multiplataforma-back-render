const pool = require("../db")

const updateAudio = async (attemptId, audioId) => {
    const result = await pool.query(
        `
        INSERT INTO exam_attempt_resources (
            attempt_id,
            resource_id,
            plays
        )
        VALUES ($1, $2, 1)

        ON CONFLICT (attempt_id, resource_id)
        DO UPDATE SET
            plays = exam_attempt_resources.plays + 1

        RETURNING *;
        `,
        [attemptId, audioId]
    );

    return result.rows[0];
};

module.exports = {
    updateAudio
}
