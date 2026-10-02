const pool = require("../db");
const { NotFoundError } = require("../utils/errors");

/** 
* Obtiene preguntas aleatorias de acuerdo al limite y sección dados
*/
const getQuestionsBySection = async (section, language, limit) => {
    const result = await pool.query(
        'SELECT * FROM questions WHERE section = $1 AND language = $2 ORDER BY RANDOM() LIMIT $3',
        [section, language, limit]
    );
    return result.rows;
}

/** 
* Obtiene preguntas aleatorias ordenadas por sets de forma aleatoria
*/
const getQuestionsBySectionAndSet = async (section, language, limit) => {
    const result = await pool.query(
        `SELECT *
        FROM questions q
        JOIN (
            SELECT resource_id, RANDOM() AS resource_id_rand
            FROM questions
            WHERE resource_id IS NOT NULL
            AND section = $1
            AND language = $2
            GROUP BY resource_id
        ) r USING (resource_id)
        ORDER BY r.resource_id_rand, RANDOM()
        LIMIT $3
        `,
        [section, language, limit]
    );
    return result.rows;
}

const getQuestionsPerSection = async () => {
    const result = await pool.query(
        `SELECT
            section,
            COUNT(*) FILTER (WHERE language = 'en') AS english,
            COUNT(*) FILTER (WHERE language = 'fr') AS french,
            COUNT(*) AS total
        FROM questions
        WHERE language IN ('en', 'fr')
        GROUP BY section
        ORDER BY section;
     `     
    );

    return result.rows;
}

const addQuestionToStudentExam = async (examId, attemptId, placeholders, values) => {    
    const result = await pool.query(
        `
        INSERT INTO exam_questions
        (exam_id, attempt_id, question_id, sort_order)
        VALUES
        ${placeholders.join(",")}
        RETURNING *`,
        [
            examId,
            attemptId,            
            ...values
        ]
    );

    return result.rows;
}

const getAll = async (itemsPerPage, page, search, language, section) => {
    const offset = (page - 1) * itemsPerPage;

    const values = [];
    const conditions = [];

    // Búsqueda
    if (search) {
        values.push(`%${search}%`);
        conditions.push(`
            (
                q.question ILIKE $${values.length}
                OR q.description ILIKE $${values.length}
            )
        `);
    }

    // Filtro por tipo
    if (language) {
        values.push(language);
        conditions.push(`q.language = $${values.length}`);
    }

    if (section) {
        values.push(section);
        conditions.push(`q.section = $${values.length}`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    // Paginación
    values.push(itemsPerPage);
    const limitIndex = values.length;

    values.push(offset);
    const offsetIndex = values.length;

    const result = await pool.query(
        `
        SELECT
            q.id,
            q.description,
            q.language,
            q.question,
            q.section,
            q.type,

            json_build_object(
                'id', r.id,
                'title', r.title,
                'url', r.url,
                'type', r.type,
                'reading', r.reading_text
            ) AS resource,

            COALESCE(
                json_agg(
                    json_build_object(
                        'option_id', qo.id,
                        'text', qo.text,
                        'img_url', qo.img_url,
                        'is_correct', qo.is_correct
                    )
                    ORDER BY qo.id
                ) FILTER (WHERE qo.id IS NOT NULL),
                '[]'
            ) AS options

        FROM questions q

        LEFT JOIN resources r
            ON r.id = q.resource_id

        LEFT JOIN question_options qo
            ON qo.question_id = q.id

        ${where}

        GROUP BY
            q.id,
            q.description,
            q.language,
            q.question,
            q.section,
            q.type,
            r.id,
            r.title,
            r.url,
            r.type,
            r.reading_text

        ORDER BY q.id ASC

        LIMIT $${limitIndex}
        OFFSET $${offsetIndex};
        `,
        values
    );

    // Total de preguntas para la paginación
    const countValues = [];
    const countConditions = [];

    if (search) {
        countValues.push(`%${search}%`);

        countConditions.push(`
            (
                question ILIKE $${countValues.length}
                OR description ILIKE $${countValues.length}
            )
        `);
    }

    if (language) {
        countValues.push(language);
        countConditions.push(`language = $${countValues.length}`);
    }

    if (section) {
        countValues.push(section);
        countConditions.push(`section = $${countValues.length}`);
    }

    const countWhere = countConditions.length
        ? `WHERE ${countConditions.join(" AND ")}`
        : "";

    const totalResult = await pool.query(
        `
        SELECT COUNT(*)::int AS total_questions
        FROM questions
        ${countWhere};
        `,
        countValues
    );
        
    return {
        data: result.rows,
        totalItems: totalResult.rows[0].total_questions,
        page,
        itemsPerPage
    };
};

const getBySectionAndResource = async (itemsPerPage, page, search, resourceId) => {
    const offset = (page - 1) * itemsPerPage;

    const values = [];
    const conditions = [];

    // Búsqueda
    if (search) {
        values.push(`%${search}%`);
        conditions.push(`
            (
                q.question ILIKE $${values.length}
                OR q.description ILIKE $${values.length}
            )
        `);
    }

    // Filtro por tipo
    if (resourceId) {
        values.push(resourceId);
        conditions.push(`q.resource_id = $${values.length}`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    // Paginación
    values.push(itemsPerPage);
    const limitIndex = values.length;

    values.push(offset);
    const offsetIndex = values.length;

    const result = await pool.query(
        `
        SELECT
            q.id,
            q.description,
            q.language,
            q.question,
            q.section,
            q.type,            

            COALESCE(
                json_agg(
                    json_build_object(
                        'option_id', qo.id,
                        'text', qo.text,
                        'img_url', qo.img_url,
                        'is_correct', qo.is_correct
                    )
                    ORDER BY qo.id
                ) FILTER (WHERE qo.id IS NOT NULL),
                '[]'
            ) AS options

        FROM questions q

        LEFT JOIN question_options qo
            ON qo.question_id = q.id

        ${where}

        GROUP BY
            q.id,
            q.description,
            q.language,
            q.question,
            q.section,
            q.type

        ORDER BY q.id ASC

        LIMIT $${limitIndex}
        OFFSET $${offsetIndex};
        `,
        values
    );

    // Total de preguntas para la paginación
    const countValues = [];
    const countConditions = [];

    if (search) {
        countValues.push(`%${search}%`);

        countConditions.push(`
            (
                question ILIKE $${countValues.length}
                OR description ILIKE $${countValues.length}
            )
        `);
    }

    if (resourceId) {
        countValues.push(resourceId);
        countConditions.push(`resource_id = $${countValues.length}`);
    }

    const countWhere = countConditions.length
        ? `WHERE ${countConditions.join(" AND ")}`
        : "";

    const totalResult = await pool.query(
        `
        SELECT COUNT(*)::int AS total_questions
        FROM questions
        ${countWhere};
        `,
        countValues
    );
        
    return {
        data: result.rows,
        totalItems: totalResult.rows[0].total_questions,
        page,
        itemsPerPage
    };
};


const editQuestion = async (id, data) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Actualizar pregunta
        const questionResult = await client.query(
            `
            UPDATE questions
            SET
                description = $1,
                question = $2,
                section = $3,
                type = $4
            WHERE id = $5
            RETURNING *
            `,
            [
                data.description,
                data.question,
                data.section,
                data.type,
                id
            ]
        );

        if (questionResult.rowCount === 0) {
            throw new NotFoundError("Question not found");
        }

        // Actualizar opciones
        for (const option of data.options) {
            await client.query(
                `
                UPDATE question_options
                SET
                    text = $1,
                    img_url = $2,
                    is_correct = $3
                WHERE id = $4
                  AND question_id = $5
                `,
                [
                    option.text,
                    option.img_url,
                    option.is_correct,
                    option.option_id,
                    id
                ]
            );
        }

        await client.query("COMMIT");

        return questionResult.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const addQuestion = async (data) => {
    const questionResult = await pool.query(
        `
        INSERT INTO questions (
            description,
            language,
            question,
            section,
            resource_id,
            type
        )
        VALUES($1, $2, $3, $4, $5, $6)                             
        RETURNING *
        `,
        [
            data?.description,
            data?.language,
            data?.question,
            data?.section,
            data?.resourceId,
            data?.type            
        ]
    );

    return questionResult.rows[0];
}

const addMultipleAnswerQuestion = async (data) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Actualizar pregunta
        const questionResult = await client.query(
            `
            INSERT INTO questions (
                description,
                language,
                question,
                section,
                resource_id,
                type
            )
            VALUES($1, $2, $3, $4, $5, $6)                             
            RETURNING *
            `,
            [
                data?.description,
                data?.language,
                data?.question,
                data?.section,
                data?.resourceId,
                data?.type,                
            ]
        );

        if (questionResult.rowCount === 0) {
            throw new NotFoundError("Error");
        }

        // Actualizar opciones
        for (const option of data?.options) {
            await client.query(
                `
                INSERT INTO question_options (
                    text,
                    img_url,
                    is_correct,
                    question_id
                )
                VALUES($1, $2, $3, $4)
                `,
                [
                    option?.text,
                    option?.img_url,
                    option?.is_correct,                    
                    questionResult.rows[0]?.id
                ]
            );
        }

        await client.query("COMMIT");

        return questionResult.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


module.exports = {
    getQuestionsBySection,
    getQuestionsBySectionAndSet,
    getQuestionsPerSection,
    getBySectionAndResource,
    addQuestionToStudentExam,
    getAll,
    editQuestion,
    addQuestion,
    addMultipleAnswerQuestion
}