const pool = require("../db");
const { NotFoundError } = require("../utils/errors");

/**
 * Verifica si se escucho el audio
 */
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

const getResourceById = async (resourceId) => {
    const result = await pool.query(
        `
            SELECT * FROM resources WHERE id = $1 LIMIT 1;
        `,
        [resourceId]
    );

    return result.rows[0];
    
}

const getResourcesBySection = async (
    itemsPerPage,
    page,
    search,
    language,
    section
) => {

    const offset = (page - 1) * itemsPerPage;

    const values = [];
    const conditions = [];

    if (search) {
        values.push(`%${search}%`);
        conditions.push(`r.title ILIKE $${values.length}`);
    }

    if (language) {
        values.push(language);
        conditions.push(`r.language = $${values.length}`);
    }

    if (section) {
        values.push(section);
        conditions.push(`r.section = $${values.length}`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    let joinCondition = "";

    if (section) {
        values.push(section);
        joinCondition = `AND q.section = $${values.length}`;
    }
    
    // COUNT
    const totalResult = await pool.query(
        `
        SELECT COUNT(*) AS total_items
        FROM resources r

        LEFT JOIN questions q
            ON q.resource_id = r.id
            ${joinCondition}

        ${where}

        GROUP BY r.id;
        `,
        values
    );

    const totalItems = totalResult.rowCount;

    // Pagination
    const paginationValues = [...values];

    paginationValues.push(itemsPerPage);
    const limitIndex = paginationValues.length;

    paginationValues.push(offset);
    const offsetIndex = paginationValues.length;

    // Resources
    const result = await pool.query(
        `
        SELECT
            r.id,
            r.type,
            r.title,
            r.language,
            COUNT(q.id) AS total_questions

        FROM resources r

        LEFT JOIN questions q
            ON q.resource_id = r.id
            ${joinCondition}

        ${where}

        GROUP BY
            r.id,
            r.type,
            r.title,
            r.language

        ORDER BY r.id

        LIMIT $${limitIndex}
        OFFSET $${offsetIndex};
        `,
        paginationValues
    );

    console.log( `
        SELECT
            r.id,
            r.type,
            r.title,
            r.language,
            COUNT(q.id) AS total_questions

        FROM resources r

        LEFT JOIN questions q
            ON q.resource_id = r.id
            ${joinCondition}

        ${where}

        GROUP BY
            r.id,
            r.type,
            r.title,
            r.language

        ORDER BY r.id

        LIMIT $${limitIndex}
        OFFSET $${offsetIndex};
        `,
        paginationValues)
    
    return {
        data: result.rows,
        totalItems
    };
};

const editResource = async (id, type, title, readingText, audioUrl) => {
    const res = await pool.query(
        `
        UPDATE resources
        SET
            title = $1,
            type = $2,
            url = $3,
            reading_text = $4
        WHERE id = $5
        `,
        [
            title,
            type,
            type === "audio" ? audioUrl : null,
            type === "text" ? readingText : null,
            id
        ]
    );

    return res.rowCount > 0;
}

const addResource = async (type, title, readingText, audioUrl, section, language) => {    
    const res = await pool.query(
        `
        INSERT INTO resources (
            title,
            type,
            url,
            reading_text,
            section,
            language
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
            title,
            type,
            type === "audio" ? audioUrl : null,
            type === "text" ? readingText : null,
            section,
            language            
        ]
    );

    return res.rowCount > 0;
}

module.exports = {
    updateAudio,
    getResourcesBySection,
    getResourceById,
    editResource,
    addResource
}
