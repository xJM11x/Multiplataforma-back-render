const pool = require("../db")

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
            SELECT set, RANDOM() AS set_rand
            FROM questions
            WHERE set IS NOT NULL
            AND section = $1
            AND language = $2
            GROUP BY set
        ) r USING (set)
        ORDER BY r.set_rand, RANDOM()
        LIMIT $3
        `,
        [section, language, limit]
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


module.exports = {
    getQuestionsBySection,
    getQuestionsBySectionAndSet,
    addQuestionToStudentExam
}