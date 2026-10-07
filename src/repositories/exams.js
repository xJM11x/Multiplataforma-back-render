const pool = require("../db")

const getExamById = async (examId) => {
    const result = await pool.query(
        'SELECT * FROM exams WHERE id = $1',
        [examId]
    )
    
    return result.rows[0];
}

const getExamByGroupExam = async (groupExam) => {
    const result = await pool.query(
        `SELECT
            e.id,
            e.language
            FROM exams e
            LEFT JOIN group_exams ge
                ON ge.exam_id = e.id
            WHERE ge.id = $1
        `,
        [groupExam]
    )
    
    return result.rows[0];
}

const assignToGroup = async (examId, groupId, availableUntil) => {
    const result = await pool.query(
        'INSERT INTO group_exams (exam_id, group_id, available_until, assignment_type) VALUES ($1, $2, $3, $4) RETURNING *',
        [examId, groupId, availableUntil, "group"]
    );

    return result.rows[0]; 
}

const assignToStudent = async (examId, studentId, availableUntil) => {
    const result = await pool.query(
        'INSERT INTO group_exams (exam_id, user_id, available_until, assignment_type) VALUES ($1, $2, $3, $4) RETURNING *',
        [examId, studentId, availableUntil, "student"]
    )

    return result.rows[0];
}

const assignToCareer = async (examId, careerId, availableUntil) => {
    const result = await pool.query(
        'INSERT INTO group_exams (exam_id, career_id, available_until, assignment_type) VALUES ($1, $2, $3, $4) RETURNING *',
        [examId, careerId, availableUntil, "career"]
    )

    return result.rows[0];
}

const assignToAll = async (examId, availableUntil) => {
    const result = await pool.query(
        'INSERT INTO group_exams (exam_id, available_until, assignment_type) VALUES ($1, $2, $3) RETURNING *',
        [examId, availableUntil, "global"]
    )

    return result.rows[0];
}


const getAll = async () => {
    const result = await pool.query(
        'SELECT * FROM exams WHERE is_active = TRUE'
    )

    return result.rows;
}

const getAllForTeacher = async (teacherId) => {
    const result = await pool.query(
        'SELECT * FROM exams WHERE teacher_id = $1',
        [teacherId]
    )

    return result.rows;
}

/**
 * Obtener todos los exmanes del estudiante
 * @param {*} studentId 
 * @returns 
 */
const getAllForStudent = async (studentId) =>{
    const result = await pool.query(
        `SELECT DISTINCT ON (ge.id)
            e.*,
            ge.id AS group_exam_id,
            g.name AS group_name,
            ea.id AS attempt_id,
            ea.score,
            ea.is_completed,
            ea.last_answered,
            u.name AS teacher_name

        FROM group_exams ge

        JOIN exams e
            ON e.id = ge.exam_id

        JOIN users u
            ON u.id = e.teacher_id

        -- Alumno que está consultando
        JOIN users student
            ON student.id = $1

        LEFT JOIN groups g
            ON g.id = ge.group_id

        LEFT JOIN group_users gu
            ON gu.group_id = ge.group_id
            AND gu.user_id = $1

        LEFT JOIN LATERAL (
            SELECT *
            FROM exam_attempts ea
            WHERE ea.group_exam_id = ge.id
            AND ea.student_id = $1
            ORDER BY ea.id DESC
            LIMIT 1
        ) ea ON true

        WHERE
            (
                -- Asignado al grupo
                (ge.assignment_type = 'group'
                AND gu.user_id IS NOT NULL)

                OR

                -- Asignado directamente al alumno
                (ge.assignment_type = 'student'
                AND ge.user_id = $1)

                OR

                -- Asignado a la carrera
                (ge.assignment_type = 'career'
                AND ge.career_id = student.career_id)

                OR

                -- Asignación global
                ge.assignment_type = 'global'
            )

            AND (
                ea.is_completed IS NOT TRUE
                OR ea.id IS NULL
            );
        `,
        [studentId]
    )
    
    return result.rows;
}

const getCompletedExams = async (studentId) => {
    const result = await pool.query(
        `SELECT DISTINCT ON (ge.id)
            e.*,
            ge.id as group_exam_id,
            g.name as group_name,
            ea.id AS attempt_id,
            ea.score,
            ea.is_completed,
            ea.last_answered,
            u.name AS teacher_name

            FROM exam_attempts ea				
			
			JOIN group_exams ge
				ON ge.id = ea.group_exam_id
            
            JOIN exams e
                ON e.id = ge.exam_id

            JOIN users u
                ON u.id = e.teacher_id            

            LEFT JOIN groups g
                ON g.id = ge.group_id

            LEFT JOIN group_users gu
                ON gu.group_id = ge.group_id                           

            WHERE ea.student_id = $1
            AND ea.is_completed = TRUE;
        `,
        [studentId]
    )

    return result.rows;
}

const getByGroup = async (groupId) => {
    const result = await pool.query(
        `
        SELECT
        ge.*,
        e.*
        FROM group_exams ge

        JOIN exams e
            ON e.id = ge.exam_id
        
        WHERE group_id = $1
        `,
        [groupId]
    )

    return result.rows;
}

//TODO
const searchExamByStudentAndExam = async (studentId, groupExamId) =>{
    const result = await pool.query(
        `     SELECT            
            DISTINCT 
            e.*,      
            g.name as group_name
            FROM group_exams ge

            JOIN exams e
                ON e.id = ge.exam_id

            JOIN users student
                ON student.id = $1

            LEFT JOIN group_users gu
                ON gu.group_id = ge.group_id
				AND gu.user_id = 2

            LEFT JOIN groups g
                ON g.id = ge.group_id

             WHERE ge.id = $2 AND
            (
                -- Asignado al grupo
                (ge.assignment_type = 'group'
                AND gu.user_id IS NOT NULL)

                OR

                -- Asignado directamente al alumno
                (ge.assignment_type = 'student'
                AND ge.user_id = $1)

                OR

                -- Asignado a la carrera
                (ge.assignment_type = 'career'
                AND ge.career_id = student.career_id)

                OR

                -- Asignación global
                ge.assignment_type = 'global'
            )			
			;
        `,
        [studentId, groupExamId]
    )
    
    return result.rows[0];
}

/**
 * Obtener las preguntas del examen para el estudiante
 *  
 * @param {*} attemptId 
 * @param {*} itemsPerPage 
 * @param {*} page 
 * @param {*} lastAnswered 
 * @returns 
 */
const getQuestionsForStudent = async (attemptId, itemsPerPage, lastAnswered = 0) => {
    
    if(!lastAnswered){
        lastAnswered = 0;
    }

    const sectionData = await pool.query(
        `
        SELECT 
            section                  
        FROM exam_attempt_sections
        WHERE attempt_id = $1
        AND is_completed = false
        ORDER BY section LIMIT 1;
        `,
        [attemptId]
    );        

    console.log(sectionData.rows[0]);
    
    if(sectionData.rowCount == 0){
        return false;
    }
    

    const result = await pool.query(
        `
        SELECT
            eq.exam_id,
            eq.attempt_id,
            eq.question_id,
            eq.sort_order,
            eq.points,

            q.question,
            q.language,
            q.section,
            q.type,

            json_build_object(
                'id', r.id,
                'title', r.title,
                'url', r.url,
                'type', r.type,
                'reading', r.reading_text
            ) AS resource,

            json_agg(
                json_build_object(
                    'option_id', qo.id,
                    'img_url', qo.img_url,
                    'text', qo.text
                )
                ORDER BY qo.id
            ) AS options

        FROM exam_questions eq

        JOIN questions q
            ON q.id = eq.question_id

        LEFT JOIN resources r
            ON r.id = q.resource_id

        LEFT JOIN question_options qo
            ON qo.question_id = q.id

        WHERE eq.attempt_id = $1
            AND eq.question_id IN (
                    SELECT question_id
                    FROM exam_questions
                    WHERE attempt_id = $1
                    AND sort_order > $3                  
                    ORDER BY sort_order                    
            )
        AND q.section = $4

        GROUP BY
            eq.exam_id,
            eq.attempt_id,
            eq.question_id,
            eq.sort_order,
            eq.points,
            q.question,
            q.language,
            q.section,
            q.type,
            r.id,
            r.title,
            r.url,
            r.type

        ORDER BY eq.sort_order
        LIMIT $2;
        `,
        [attemptId, itemsPerPage, lastAnswered, sectionData.rows[0].section]
    );

    const totalQuestionsResult = await pool.query(
        `
        SELECT COUNT(*)::int AS total_questions
        FROM exam_questions
        WHERE attempt_id = $1;
        `,
        [attemptId]
    );    

    const sectionsResult = await pool.query(
        `
        SELECT 
            section,
            time_limit,
            started_at,
            finish_limit,
            is_completed
        FROM exam_attempt_sections
        WHERE attempt_id = $1        
        ORDER BY section;
        `,
        [attemptId]
    );   

    
    const resources = [];
    const resourceIds = new Set();

    const questions = result.rows.map(({ resource, ...question }) => {

        if (resource?.id && !resourceIds.has(resource.id)) {
            resources.push(resource);
            resourceIds.add(resource.id);
        }

        return {
            ...question,
            resource_id: resource?.id ?? null
        };
    });

    return {
        data: questions,

        resources,

        sections: sectionsResult.rows,

        totalItems: totalQuestionsResult.rows[0].total_questions
    };
};

const answerQuestion = async (
    attemptId,
    questionId,
    answerId,
    text,
    audioUrl
) => {

    if (answerId && text) {
        throw new Error("You can only answer with an option or text");
    }

    const optionId = answerId === "" || answerId == null
        ? null
        : Number(answerId);

    const answerText = text === "" || text == null
        ? null
        : text;

    const answerUrl = audioUrl === "" || audioUrl == null
        ? null
        : audioUrl;

    const result = await pool.query(
        `
        INSERT INTO exam_answers 
        (
            attempt_id,
            question_id,
            option_id,
            answer_text,
            answer_url
        ) 
        VALUES ($1, $2, $3, $4, $5)

        ON CONFLICT (attempt_id, question_id)
        DO UPDATE SET
            option_id = EXCLUDED.option_id,
            answer_text = EXCLUDED.answer_text,
            answer_url = EXCLUDED.answer_url

        RETURNING *
        `,
        [
            attemptId,
            questionId,
            optionId,
            answerText,
            answerUrl
        ]
    );

    return result.rows[0];
};

const getExamQuestion = async (attemptId, questionId) => {
    const result = await pool.query(
        `
        SELECT eq.sort_order, q.section
        FROM exam_questions eq
        JOIN questions q
            ON q.id = eq.question_id

        WHERE attempt_id = $1 AND question_id = $2
        `,
        [attemptId, questionId]
    );    

    return result.rows[0];
}

const updateLastAnswered = async (sortOrder,attemptId) => {
    
    const result = await pool.query(
        `
        UPDATE exam_attempts
        SET last_answered = GREATEST(COALESCE(last_answered, 0), $1)
        WHERE id = $2
        `,
        [sortOrder, attemptId]
    );        
}

const getExamAttemptById = async (attemptId) => {
    const result = await pool.query(
        'SELECT * FROM exam_attempts WHERE id = $1',
        [attemptId]
    );

    return result.rows[0];
}

const getExamAttempt = async (attemptId, studentId) => {
    const result = await pool.query(
        'SELECT * FROM exam_attempts WHERE id = $1 AND student_id = $2',
        [attemptId, studentId]
    );
    
    const totalQuestionsResult = await pool.query(
        `
        SELECT COUNT(*)::int AS total_questions
        FROM exam_questions
        WHERE attempt_id = $1;
        `,
        [attemptId]
    )
    
    if(result.rowCount <= 0){
        return null;
    }

    return {
        ...result.rows[0],
        totalQuestions: totalQuestionsResult.rows[0].total_questions
    }
}

const getExamGroup = async (groupExamId) => {    
    const result =  await pool.query(`
            SELECT * FROM group_exams WHERE id = $1 LIMIT 1
        `, [groupExamId]);

    return result.rows[0];
}

/**
 * Se obtiene mediante el groupExamId
 * @param {*} groupExamId 
 * @param {*} studentId 
 * @returns 
 */
const getExamAttemptForStudent = async (groupExamId, studentId) => {    
    const result = await pool.query(
        'SELECT * FROM exam_attempts WHERE group_exam_id = $1 AND student_id = $2 ORDER BY id DESC LIMIT 1',
        [groupExamId,studentId]
    );

    if(result.rowCount === 0){
        return null;
    }

    return result.rows[0];
}


/**
 * Suma los puntos de las preguntas por seccion
 * @param {*} attemptId 
 * @returns 
 */
const qualifyExam = async (attemptId) => {
    const result = await pool.query(
        `
        SELECT
            q.section,

            COALESCE(
                SUM(
                    CASE
                        WHEN qo.is_correct = TRUE
                        THEN eq.points
                        ELSE 0
                    END
                ),
                0
            ) AS score_per_section

        FROM exam_questions eq

        JOIN questions q
            ON q.id = eq.question_id

        LEFT JOIN exam_answers ea
            ON ea.question_id = eq.question_id
            AND ea.attempt_id = eq.attempt_id

        LEFT JOIN question_options qo
            ON qo.id = ea.option_id

        WHERE eq.attempt_id = $1
          AND q.type = 'multiple_choice'

        GROUP BY q.section
        ORDER BY q.section;
        `,
        [attemptId]
    );
    

    return result.rows;
};

// Espera el resultado de la calificacion de los examenes
const updateAttempt = async (result, attemptId, totalQuestions, totalScore, sectionLevels) => {    
    const sectionScores = {};

    for (const row of result) {
        sectionScores[row.section] = Number(row.score_per_section);
    }

    await pool.query(
        `
        UPDATE exam_attempts
        SET 
            score = $2,
            section_scores = $3,
            last_answered = $4,
            is_completed = true,
            finished_at = NOW(),
            section_levels = $5
        WHERE id = $1
        `,
        [attemptId, totalScore, sectionScores, totalQuestions, sectionLevels]
    );

    return { totalScore, sectionScores };
};

const updateSectionScores = async (attemptId, scores) => {
    const updatedSections = [];

    for (const section of scores) {
        const result = await pool.query(
            `
            UPDATE exam_attempt_sections
            SET
                score = $1,
                is_completed = TRUE
            WHERE attempt_id = $2
              AND section = $3
            RETURNING *
            `,
            [
                Number(section.score_per_section),
                attemptId,
                section.section
            ]
        );

        updatedSections.push(result.rows[0]);
    }

    return updatedSections;
};


const getStudentsByExam = async (
    examId,
    itemsPerPage,
    page,
    orderBy,
    completed,
    search
) => {

    const orderMap = {
        "lastname": "u.last_name ASC",
        "-lastname": "u.last_name DESC",
        "name": "u.name ASC",
        "-name": "u.name DESC",
        "plate": "u.plate ASC",
        "-plate": "u.plate DESC",
        "score": "ea.score ASC",
        "-score": "ea.score DESC"
    };

    const ordered = orderMap[orderBy] || "u.last_name ASC";

    let filters = "";
    let values = [];
    let paramIndex = 1;

    if (search) {
        filters += `
            AND (
                u.name ILIKE $${paramIndex} OR
                u.last_name ILIKE $${paramIndex} OR
                u.plate ILIKE $${paramIndex}
            )
        `;

        values.push(`%${search}%`);
        paramIndex++;
    }

    if (completed === "true") {
        completed = true;
    } else if (completed === "false") {
        completed = false;
    }

    if (isBoolean(completed)) {

        if (completed === false) {
            filters += `
                AND ea.is_completed IS NOT TRUE
            `;
        } else {
            filters += `
                AND ea.is_completed = $${paramIndex}
            `;

            values.push(true);
            paramIndex++;
        }
    }

    values.push(examId);
    const examIdParam = paramIndex++;

    values.push(itemsPerPage);
    const limitParam = paramIndex++;

    values.push(page);
    const pageParam = paramIndex++;

    const query = `
        SELECT DISTINCT ON (u.id)
            u.id,
            u.name,
            u.last_name,
            u.plate,

            ea.id AS attempt_id,
            ea.score,
            ea.is_completed,
            ea.section_scores

        FROM group_exams ge

        LEFT JOIN group_users gu
            ON gu.group_id = ge.group_id

        JOIN users u
            ON u.id = gu.user_id
            OR u.id = ge.user_id

        LEFT JOIN LATERAL (
            SELECT
                ea.id,
                ea.score,
                ea.is_completed,
                ea.section_scores
            FROM exam_attempts ea
            WHERE ea.group_exam_id = ge.id
              AND ea.student_id = u.id
            ORDER BY ea.id DESC
            LIMIT 1
        ) ea ON TRUE

        WHERE ge.exam_id = $${examIdParam}
        ${filters}

        ORDER BY u.id, ${ordered}

        LIMIT $${limitParam}
        OFFSET ($${pageParam} - 1) * $${limitParam};
    `;

    const result = await pool.query(
        query,
        values
    );

    return result.rows;
};


const createExam = async (sections, title, language, teacherId) => {
    const result = await pool.query(
        'INSERT INTO exams (sections, title, language, teacher_id) VALUES ($1, $2, $3, $4) RETURNING *',
        [JSON.stringify(sections), title, language, teacherId]
    )

    return result.rows[0];
}

const createAttempt = async (examId, studentId) => {
    const result = await pool.query(
        `
        INSERT INTO exam_attempts (
            group_exam_id,
            student_id
        )
        VALUES (
            $1,
            $2            
        )
        RETURNING *
        `,
        [examId, studentId]
    );

    return result.rows[0];
};

const checkQuestionsByAttemptId = async (attemptId) => {
    const result = await pool.query(
        'SELECT * FROM exam_questions WHERE attempt_id = $1',
        [attemptId]
    );

    if(result.rowCount === 0){
        return null;
    }

    return result.rowCount;
}

const getExpiredAttempts = async () => {
    const result = await pool.query(`
        SELECT
            ea.*,
            COUNT(eq.*)::int AS "totalQuestions"
        FROM exam_attempts ea

        JOIN group_exams ge
            ON ge.id = ea.group_exam_id

        LEFT JOIN exam_questions eq
            ON eq.attempt_id = ea.id

        WHERE ea.is_completed = FALSE
          AND (              
              ge.available_until <= NOW()
          )

        GROUP BY ea.id;
    `);

    return result.rows;
};

const getExpiredSections = async () => {
    const result = await pool.query(`
        SELECT
            eas.*,
            ea.student_id,
            ea.group_exam_id,
            ea.student_id
        FROM exam_attempt_sections eas

        JOIN exam_attempts ea
            ON ea.id = eas.attempt_id

        JOIN group_exams ge
            ON ge.id = ea.group_exam_id

        WHERE ea.is_completed = FALSE
          AND (
              eas.finish_limit <= NOW()
              OR ge.available_until <= NOW()
          )

        ORDER BY eas.attempt_id, eas.section;
    `);

    return result.rows;
};

const createAttemptSections = async (attemptId, sections) => {

    for (const section of sections) {
        await pool.query(
            `
            INSERT INTO exam_attempt_sections (
                attempt_id,
                section,
                time_limit,
                total_questions
            )
            VALUES ($1, $2, $3, $4)
            `,
            [
                attemptId,
                section.section,
                section.timeLimit,
                section.numQuestions
            ]
        );
    }
};

const startAttemptSection = async (attemptId, section) => {

    const result = await pool.query(
        `
        UPDATE exam_attempt_sections
        SET
            started_at = NOW(),
            finish_limit = NOW() + (time_limit * INTERVAL '1 minute')
        WHERE attempt_id = $1
          AND section = $2
          AND started_at IS NULL
        RETURNING *;
        `,
        [attemptId, section]
    );

    if (result.rows.length > 0) {
        return result.rows[0];
    }

    // Ya había comenzado
    const existing = await pool.query(
        `
        SELECT *
        FROM exam_attempt_sections
        WHERE attempt_id = $1
          AND section = $2;
        `,
        [attemptId, section]
    );

    return existing.rows[0];
};

const isLastQuestionOfSection = async (
    attemptId,
    questionId,
    section
) => {

    const result = await pool.query(
        `
        SELECT NOT EXISTS (
            SELECT 1
            FROM exam_questions eq
            JOIN questions q
                ON q.id = eq.question_id
            WHERE eq.attempt_id = $1
              AND q.section = $2
              AND eq.sort_order > (
                    SELECT sort_order
                    FROM exam_questions
                    WHERE attempt_id = $1
                      AND question_id = $3
              )
        ) AS is_last
        `,
        [attemptId, section, questionId]
    );

    return result.rows[0].is_last;
};

const completeAttemptSection = async (attemptId, section) => {

    const result = await pool.query(
        `
        UPDATE exam_attempt_sections
        SET
            is_completed = TRUE
        WHERE attempt_id = $1
          AND section = $2
          AND is_completed = FALSE
        RETURNING *
        `,
        [attemptId, section]
    );

    return result.rows[0];
};

const getAttemptSection = async (attemptId, section) => {
    const result = await pool.query(
        `
        SELECT
            eas.*,
            COUNT(eq.*)::int AS "totalQuestions"    
        FROM exam_attempt_sections eas
        
        JOIN exam_questions eq
            ON eq.attempt_id = $1
        JOIN questions q
            ON q.id = eq.question_id
        WHERE eas.attempt_id = $1
        AND eas.section = $2
        AND q.section = $2
        GROUP BY eas.id;
        `,
        [attemptId, section]
    )

    return result.rows[0];
}

const areAllSectionsCompleted = async (attemptId) => {
    const result = await pool.query(
        `
        SELECT NOT EXISTS (
            SELECT 1
            FROM exam_attempt_sections
            WHERE attempt_id = $1
              AND is_completed = FALSE
        ) AS all_completed
        `,
        [attemptId]
    );

    return result.rows[0].all_completed;
};

const getAttemptTotalScore = async (attemptId) => {

    const result = await pool.query(
        `
        SELECT COALESCE(SUM(score), 0)::int AS total_score
        FROM exam_attempt_sections
        WHERE attempt_id = $1
        `,
        [attemptId]
    );

    return result.rows[0].total_score;
};

const getNextSection = async (attemptId, currentSection) => {

    const result = await pool.query(
        `
        SELECT *
        FROM exam_attempt_sections
        WHERE attempt_id = $1
          AND section > $2
          AND is_completed = FALSE
        ORDER BY section ASC
        LIMIT 1
        `,
        [attemptId, currentSection]
    );

    return result.rows[0];
};

const isBoolean = (variable) => typeof variable === "boolean";

module.exports = {
    getExamById,
    assignToGroup,
    assignToStudent,
    getAll, 
    getAllForTeacher,
    getAllForStudent,
    getQuestionsForStudent,
    getExamAttemptForStudent,
    answerQuestion,
    getExamAttempt,    
    qualifyExam,
    getStudentsByExam,
    createExam,
    createAttempt,
    searchExamByStudentAndExam,
    checkQuestionsByAttemptId,
    getExamQuestion,
    updateLastAnswered, 
    updateAttempt,
    getByGroup,
    getCompletedExams,
    getExamGroup,
    getExpiredAttempts,
    createAttemptSections,
    startAttemptSection,
    isLastQuestionOfSection,
    completeAttemptSection,
    areAllSectionsCompleted,
    getAttemptSection,
    updateSectionScores,
    getAttemptTotalScore,
    getNextSection,
    getExpiredSections,
    getExamAttemptById,
    assignToCareer,
    assignToAll,
    getExamByGroupExam
}