const pool = require("../db");
const { paginateQuery } = require("../helpers/pagination");
const { BadRequestError } = require("../utils/errors");

const getExamById = async (examId, institutionId) => {
    const result = await pool.query(
        `SELECT id, title, language, type, teacher_id, sections, is_active
         FROM exams WHERE id = $1 AND institution_id = $2`,
        [examId, institutionId]
    )
    
    return result.rows[0];
}

const updateExam = async (examId, institutionId, data) => {
    const result = await pool.query(
        `UPDATE exams
         SET title = COALESCE($3, title),
             language = COALESCE($4, language),
             sections = COALESCE($5::JSONB, sections)
         WHERE id = $1 AND institution_id = $2
         RETURNING id, title, language, type, teacher_id, sections, is_active`,
        [
            examId,
            institutionId,
            data.title ?? null,
            data.language ?? null,
            data.sections === undefined ? null : JSON.stringify(data.sections)
        ]
    );

    return result.rows[0];
};

const deactivateExam = async (examId, institutionId) => {
    const result = await pool.query(
        `UPDATE exams
         SET is_active = FALSE
         WHERE id = $1 AND institution_id = $2 AND is_active = TRUE
         RETURNING id, title, is_active`,
        [examId, institutionId]
    );

    return result.rows[0];
};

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

const assignToGroup = async (examId, groupId, availableUntil, institutionId) => {
    const result = await pool.query(
        `INSERT INTO group_exams (exam_id, group_id, available_until, assignment_type, institution_id)
         SELECT $1, $2, $3, $4, $5
         WHERE EXISTS (
             SELECT 1 FROM exams e JOIN groups g ON g.id = $2
             WHERE e.id = $1 AND e.institution_id = $5 AND g.institution_id = $5
         )
         RETURNING id, exam_id, group_id, user_id, career_id, available_from,
                   available_until, max_attempts, assignment_type, institution_id`,
        [examId, groupId, availableUntil, "group", institutionId]
    );

    return result.rows[0]; 
}

const assignToStudent = async (examId, studentId, availableUntil, institutionId) => {
    const result = await pool.query(
        `INSERT INTO group_exams (exam_id, user_id, available_until, assignment_type, institution_id)
         SELECT $1, $2, $3, $4, $5
         WHERE EXISTS (
             SELECT 1 FROM exams e
             JOIN user_institutions ui
                 ON ui.user_id = $2
                AND ui.institution_id = $5
                AND ui.role = 'student'
                AND ui.is_active = TRUE
             WHERE e.id = $1 AND e.institution_id = $5
         )
         RETURNING id, exam_id, group_id, user_id, career_id, available_from,
                   available_until, max_attempts, assignment_type, institution_id`,
        [examId, studentId, availableUntil, "student", institutionId]
    )

    return result.rows[0];
}

const assignToCareer = async (examId, careerId, availableUntil, institutionId) => {
    const result = await pool.query(
        `INSERT INTO group_exams (exam_id, career_id, available_until, assignment_type, institution_id)
         SELECT $1, $2, $3, $4, $5
         WHERE EXISTS (
             SELECT 1 FROM exams e JOIN careers c ON c.id = $2
             WHERE e.id = $1 AND e.institution_id = $5 AND c.institution_id = $5
         )
         RETURNING id, exam_id, group_id, user_id, career_id, available_from,
                   available_until, max_attempts, assignment_type, institution_id`,
        [examId, careerId, availableUntil, "career", institutionId]
    )

    return result.rows[0];
}

const assignToAll = async (examId, availableUntil, institutionId) => {
    const result = await pool.query(
        `INSERT INTO group_exams (exam_id, available_until, assignment_type, institution_id)
         SELECT $1, $2, $3, $4
         WHERE EXISTS (SELECT 1 FROM exams WHERE id = $1 AND institution_id = $4)
         RETURNING id, exam_id, group_id, user_id, career_id, available_from,
                   available_until, max_attempts, assignment_type, institution_id`,
        [examId, availableUntil, "global", institutionId]
    )

    return result.rows[0];
}


const getAll = async (institutionId) => {
    const result = await pool.query(
        `SELECT id, title, language, type, teacher_id, sections, is_active
         FROM exams WHERE is_active = TRUE AND institution_id = $1`,
        [institutionId]
    )

    return result.rows;
}

const getAllForTeacher = async (teacherId, institutionId) => {
    const result = await pool.query(
        `SELECT id, title, language, type, teacher_id, sections, is_active
         FROM exams WHERE teacher_id = $1 AND institution_id = $2`,
        [teacherId, institutionId]
    )

    return result.rows;
}

/**
 * Obtener todos los exámenes pendientes del estudiante
 * @param {number} studentId
 * @param {number} page
 * @param {number} itemsPerPage
 * @returns
 */
const getAllForStudent = async (
    studentId,
    page = 1,
    itemsPerPage = 10,
    institutionId
) => {

    const query = `
        SELECT DISTINCT ON (ge.id)
            e.id,
            e.title,
            e.language,
            e.type,
            e.teacher_id,
            e.sections,
            e.is_active,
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

        JOIN users student
            ON student.id = $1
        JOIN user_institutions ui
            ON ui.user_id = student.id
           AND ui.institution_id = $2
           AND ui.role = 'student'
           AND ui.is_active = TRUE

        LEFT JOIN groups g
            ON g.id = ge.group_id

        LEFT JOIN group_users gu
            ON gu.group_id = ge.group_id
            AND gu.user_id = $1

        LEFT JOIN LATERAL (
            SELECT id, score, is_completed, last_answered
            FROM exam_attempts ea
            WHERE ea.group_exam_id = ge.id
            AND ea.student_id = $1
            ORDER BY ea.id DESC
            LIMIT 1
        ) ea ON true

        WHERE
            ge.institution_id = $2
            AND (
                (ge.assignment_type = 'group'
                AND gu.user_id IS NOT NULL)

                OR

                (ge.assignment_type = 'student'
                AND ge.user_id = $1)

                OR

                (ge.assignment_type = 'career'
                AND ge.career_id = ui.career_id)

                OR

                ge.assignment_type = 'global'
            )

            AND (
                ea.is_completed IS NOT TRUE
                OR ea.id IS NULL
            )

        ORDER BY ge.id DESC
    `;

    const countQuery = `
        SELECT COUNT(DISTINCT ge.id) AS total_items

        FROM group_exams ge

        JOIN users student
            ON student.id = $1
        JOIN user_institutions ui
            ON ui.user_id = student.id
           AND ui.institution_id = $2
           AND ui.role = 'student'
           AND ui.is_active = TRUE

        LEFT JOIN group_users gu
            ON gu.group_id = ge.group_id
            AND gu.user_id = $1

        LEFT JOIN LATERAL (
            SELECT ea.id, ea.is_completed
            FROM exam_attempts ea
            WHERE ea.group_exam_id = ge.id
            AND ea.student_id = $1
            ORDER BY ea.id DESC
            LIMIT 1
        ) ea ON true

        WHERE ge.institution_id = $2 AND
            (
                (ge.assignment_type = 'group'
                AND gu.user_id IS NOT NULL)

                OR

                (ge.assignment_type = 'student'
                AND ge.user_id = $1)

                OR

                (ge.assignment_type = 'career'
                AND ge.career_id = ui.career_id)

                OR

                ge.assignment_type = 'global'
            )

            AND (
                ea.is_completed IS NOT TRUE
                OR ea.id IS NULL
            )
    `;

    return await paginateQuery({
        pool,
        query,
        countQuery,
        values: [studentId, institutionId],
        page,
        itemsPerPage
    });
};

const getCompletedExams = async (studentId, institutionId) => {
    const result = await pool.query(
        `SELECT DISTINCT ON (ge.id)
            e.id,
            e.title,
            e.language,
            e.type,
            e.teacher_id,
            e.sections,
            e.is_active,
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
            AND ge.institution_id = $2
            AND ea.is_completed = TRUE;
        `,
        [studentId, institutionId]
    )

    return result.rows;
}

const getByGroup = async (groupId, institutionId) => {
    const result = await pool.query(
        `
        SELECT
        e.id,
        e.title,
        e.language,
        e.type,
        e.teacher_id,
        e.sections,
        e.is_active,
        ge.id AS group_exam_id,
        ge.exam_id,
        ge.group_id,
        ge.user_id,
        ge.career_id,
        ge.available_from,
        ge.available_until,
        ge.max_attempts,
        ge.assignment_type
        FROM group_exams ge

        JOIN exams e
            ON e.id = ge.exam_id
        
        WHERE group_id = $1 AND ge.institution_id = $2
        `,
        [groupId, institutionId]
    )

    return result.rows;
}

const searchExamByStudentAndExam = async (studentId, groupExamId, institutionId) =>{
    const result = await pool.query(
        `     SELECT            
            DISTINCT 
            e.id,
            e.title,
            e.language,
            e.type,
            e.teacher_id,
            e.sections,
            e.is_active,
            g.name as group_name
            FROM group_exams ge

            JOIN exams e
                ON e.id = ge.exam_id

            JOIN users student
                ON student.id = $1

            JOIN user_institutions ui
                ON ui.user_id = student.id
               AND ui.institution_id = $3
               AND ui.role = 'student'
               AND ui.is_active = TRUE

            LEFT JOIN group_users gu
                ON gu.group_id = ge.group_id
				AND gu.user_id = $1

            LEFT JOIN groups g
                ON g.id = ge.group_id

             WHERE ge.id = $2
             AND ge.institution_id = $3
             AND EXISTS (
                 SELECT 1 FROM user_institutions ui
                 WHERE ui.user_id = $1 AND ui.institution_id = $3
             )
             AND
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
                AND ge.career_id = ui.career_id)

                OR

                -- Asignación global
                ge.assignment_type = 'global'
            )			
			;
        `,
        [studentId, groupExamId, institutionId]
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

        RETURNING id, attempt_id, question_id, option_id, answer_text, answer_url,
                  score, review_status, reviewed_at, reviewed_by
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

const getExamAttemptById = async (attemptId, institutionId = null) => {
    const result = await pool.query(
        `SELECT ea.id, ea.group_exam_id, ea.student_id, ea.started_at, ea.finished_at, ea.score,
                ea.is_completed, ea.last_answered, ea.section_scores, ea.section_levels,
                ge.institution_id
         FROM exam_attempts ea
         JOIN group_exams ge ON ge.id = ea.group_exam_id
         WHERE ea.id = $1 AND ($2::BIGINT IS NULL OR ge.institution_id = $2)`,
        [attemptId, institutionId]
    );

    return result.rows[0];
}

const getExamAttempt = async (attemptId, studentId, institutionId = null) => {
    const result = await pool.query(
        `SELECT ea.id, ea.group_exam_id, ea.student_id, ea.started_at, ea.finished_at, ea.score,
                is_completed, last_answered, section_scores, section_levels
                , ge.institution_id
         FROM exam_attempts ea
         JOIN group_exams ge ON ge.id = ea.group_exam_id
         WHERE ea.id = $1 AND ea.student_id = $2
           AND ($3::BIGINT IS NULL OR ge.institution_id = $3)`,
        [attemptId, studentId, institutionId]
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
            SELECT id, exam_id, group_id, user_id, career_id, available_from,
                   available_until, max_attempts, assignment_type
            FROM group_exams WHERE id = $1 LIMIT 1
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
        `SELECT id, group_exam_id, student_id, started_at, finished_at, score,
                is_completed, last_answered, section_scores, section_levels
         FROM exam_attempts
         WHERE group_exam_id = $1 AND student_id = $2
         ORDER BY id DESC LIMIT 1`,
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


const qualifyPendingSections = async (attemptId) => {
    const result = await pool.query(
        `
        SELECT
            q.section,

            COALESCE(
                SUM(
                    eas.score                    
                ),
                0
            ) AS score_per_section        
        FROM exam_answers eas

        JOIN questions q
            ON q.id = eas.question_id

        WHERE eas.attempt_id = $1   
        AND q.section IN (3, 4)       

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
            RETURNING id, attempt_id, section, time_limit, started_at,
                      finish_limit, is_completed, total_questions, score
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
    groupExamId,
    itemsPerPage = 10,
    page = 1,
    orderBy = "lastname",
    pendingReview,
    search,
    institutionId
) => {
    page = Math.max(1, parseInt(page, 10) || 1);

    const orderMap = {
        lastname: "u.last_name ASC",
        "-lastname": "u.last_name DESC",
        name: "u.name ASC",
        "-name": "u.name DESC",
        plate: "u.plate ASC",
        "-plate": "u.plate DESC",
        score: "ea.score ASC NULLS LAST",
        "-score": "ea.score DESC NULLS LAST"
    };

    const ordered = orderMap[orderBy] || orderMap.lastname;

    const values = [groupExamId, institutionId];
    const conditions = [];
    let paramIndex = 3;

    // Búsqueda por nombre, apellido o matrícula
    if (search?.trim()) {
        values.push(`%${search.trim()}%`);

        conditions.push(`
            (
                u.name ILIKE $${paramIndex}
                OR u.last_name ILIKE $${paramIndex}
                OR u.plate ILIKE $${paramIndex}
            )
        `);

        paramIndex++;
    }

    // Normalizar el filtro de revisión
    if (pendingReview === "true") pendingReview = true;
    if (pendingReview === "false") pendingReview = false;

    if (typeof pendingReview === "boolean") {
        conditions.push(
            pendingReview
                ? "COALESCE(pr.pending_answers, 0) > 0"
                : "COALESCE(pr.pending_answers, 0) = 0"
        );
    }

    const whereFilters = conditions.length
        ? `AND ${conditions.join(" AND ")}`
        : "";

    const fromJoins = `
        FROM group_exams ge

        LEFT JOIN group_users gu
            ON gu.group_id = ge.group_id
            AND gu.role = 'student'

        JOIN users u
            ON (
                u.id = gu.user_id
                OR u.id = ge.user_id
            )
        JOIN user_institutions ui
            ON ui.user_id = u.id
           AND ui.institution_id = $2
           AND ui.role = 'student'
           AND ui.is_active = TRUE

        LEFT JOIN LATERAL (
            SELECT
                att.id,
                att.score,
                att.is_completed,
                att.section_scores
            FROM exam_attempts att
            WHERE att.group_exam_id = ge.id
              AND att.student_id = u.id
            ORDER BY att.id DESC
            LIMIT 1
        ) ea ON TRUE

        LEFT JOIN LATERAL (
            SELECT
                COUNT(ea_review.id)::INTEGER AS pending_answers,

                COALESCE(
                    ARRAY_AGG(
                        DISTINCT q.section
                        ORDER BY q.section
                    ) FILTER (WHERE q.section IS NOT NULL),
                    ARRAY[]::INTEGER[]
                ) AS pending_sections

            FROM exam_answers ea_review

            JOIN questions q
                ON q.id = ea_review.question_id

            WHERE ea_review.attempt_id = ea.id
              AND ea.is_completed = TRUE
              AND q.section IN (3, 4)
              AND ea_review.review_status = 'pending'
        ) pr ON TRUE
    `;

    const query = `
        SELECT DISTINCT ON (u.id)
            u.id,
            u.name,
            u.last_name,
            u.plate,

            e.id AS exam_id,
            e.title AS exam_title,

            ea.id AS attempt_id,
            ea.score,
            ea.is_completed,
            ea.section_scores,

            COALESCE(pr.pending_answers, 0)::INTEGER
                AS pending_answers,

            pr.pending_sections,

            (COALESCE(pr.pending_answers, 0) > 0)
                AS pending_review

        ${fromJoins}

        JOIN exams e
            ON e.id = ge.exam_id

        WHERE ge.id = $1
          AND ge.institution_id = $2
            ${whereFilters}

        ORDER BY u.id, ${ordered}
    `;

    const countQuery = `
        SELECT COUNT(DISTINCT u.id)::INTEGER AS total_items

        ${fromJoins}

        WHERE ge.id = $1
          AND ge.institution_id = $2
            ${whereFilters}
    `;

    return paginateQuery({
        pool,
        page,
        itemsPerPage,
        values,
        query,
        countQuery
    });
};


const createExam = async (sections, title, language, teacherId, institutionId) => {
    const result = await pool.query(
        `INSERT INTO exams (sections, title, language, teacher_id, institution_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, title, language, type, teacher_id, sections, is_active`,
        [JSON.stringify(sections), title, language, teacherId, institutionId]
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
        RETURNING id, group_exam_id, student_id, started_at, finished_at, score,
                  is_completed, last_answered, section_scores, section_levels
        `,
        [examId, studentId]
    );

    return result.rows[0];
};

const checkQuestionsByAttemptId = async (attemptId) => {
    const result = await pool.query(
        'SELECT 1 FROM exam_questions WHERE attempt_id = $1 LIMIT 1',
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
            ea.id,
            ea.group_exam_id,
            ea.student_id,
            ea.started_at,
            ea.finished_at,
            ea.score,
            ea.is_completed,
            ea.last_answered,
            ea.section_scores,
            ea.section_levels,
            ge.institution_id,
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

        GROUP BY ea.id, ge.institution_id;
    `);

    return result.rows;
};

const getExpiredSections = async () => {
    const result = await pool.query(`
        SELECT
            eas.id,
            eas.attempt_id,
            eas.section,
            eas.time_limit,
            eas.started_at,
            eas.finish_limit,
            eas.is_completed,
            eas.total_questions,
            eas.score,
            ea.student_id,
            ea.group_exam_id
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
        RETURNING id, attempt_id, section, time_limit, started_at,
                  finish_limit, is_completed, total_questions, score;
        `,
        [attemptId, section]
    );

    if (result.rows.length > 0) {
        return result.rows[0];
    }

    // Ya había comenzado
    const existing = await pool.query(
        `
        SELECT id, attempt_id, section, time_limit, started_at, finish_limit,
               is_completed, total_questions, score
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
        RETURNING id, attempt_id, section, time_limit, started_at,
                  finish_limit, is_completed, total_questions, score
        `,
        [attemptId, section]
    );

    return result.rows[0];
};

const getAttemptSection = async (attemptId, section) => {
    const result = await pool.query(
        `
        SELECT
            eas.id,
            eas.attempt_id,
            eas.section,
            eas.time_limit,
            eas.started_at,
            eas.finish_limit,
            eas.is_completed,
            eas.total_questions,
            eas.score,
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


const getAttemptTotalScoreManualAns = async (attemptId) => {

    const result = await pool.query(
        `
        SELECT COALESCE(SUM(score), 0)::int AS total_score
        FROM exam_answers
        WHERE attempt_id = $1
        `,
        [attemptId]
    );

    return result.rows[0].total_score;
};

const getNextSection = async (attemptId, currentSection) => {

    const result = await pool.query(
        `
        SELECT id, attempt_id, section, time_limit, started_at, finish_limit,
               is_completed, total_questions, score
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


const qualifyQuestion = async (score, questionId, attemptId) => {
    let formattedScore = 0;

    if(isNumber(score)){    
        formattedScore = score * 0.1;
    }
    else{
        throw new BadRequestError("Send a valid score");
    }
    
    const query = `
        UPDATE exam_answers
        SET
            score = $1,
            reviewed_at = NOW(),
            review_status = 'reviewed'
        WHERE question_id = $2 AND attempt_id = $3
        RETURNING id
    `
    const result = await pool.query(
        query, [formattedScore, questionId, attemptId]
    );


    return result.rowCount > 0;
}

const isBoolean = (variable) => typeof variable === "boolean";
const isNumber = (variable) => typeof variable === "number";

module.exports = {
    getExamById,
    updateExam,
    deactivateExam,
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
    getExamByGroupExam,
    qualifyQuestion,
    getAttemptTotalScoreManualAns,
    qualifyPendingSections
}