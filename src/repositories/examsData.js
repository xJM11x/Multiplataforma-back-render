const pool = require("../db");
const { normalizePagination } = require("../helpers/pagination");

// Informacion sobre los examenes ya contestados.

const getLastExam = async (userId) => {
    const query = `
        SELECT 
            e.language,
            e.title,
            ea.section_scores,
            e.sections            
        FROM 
        exam_attempts ea
        
        JOIN group_exams ge
            ON ge.id = ea.group_exam_id

        JOIN exams e
            ON e.id = ge.exam_id

        WHERE ea.student_id = $1
        AND ea.is_completed = TRUE
        AND e.is_active = TRUE
        AND e.language = $2

        ORDER BY ea.finished_at DESC
        LIMIT 1    
    `;

    
    
    const resultEnglish = await pool.query(
        query,
        [userId, "en"]
    )

    const resultFrench = await pool.query(
        query,
        [userId, "fr"]
    )

    return {
        english: resultEnglish.rows[0],
        french: resultFrench.rows[0]
    };
}    



/**
 * Examenes pendientes para que los maestros/admins revisen
 */
const getPendingReviews = async (userId, role, page = 1, limit = 10) => {
    const pagination = normalizePagination({
        page,
        itemsPerPage: limit
    });
    page = pagination.page;
    limit = pagination.itemsPerPage;
    const { offset } = pagination;

    const query = `
        SELECT
            a.id AS attempt_id,
            a.student_id,
            a.finished_at,

            u.name AS student_name,
            u.last_name AS student_last_name,

            e.id AS exam_id,
            e.title AS exam_title,

            ge.assignment_type,
            g.id AS group_id,
            g.name AS group_name,

            COUNT(ea.id)::INTEGER AS pending_answers,

            ARRAY_AGG(DISTINCT q.section ORDER BY q.section)
                AS pending_sections

        FROM exam_attempts a

        JOIN users u
            ON u.id = a.student_id

        JOIN group_exams ge
            ON ge.id = a.group_exam_id

        JOIN exams e
            ON e.id = ge.exam_id

        JOIN exam_answers ea
            ON ea.attempt_id = a.id

        JOIN questions q
            ON q.id = ea.question_id

        LEFT JOIN groups g
            ON g.id = ge.group_id

        WHERE
            q.section IN (3, 4)
            AND ea.review_status = 'pending'
            AND a.is_completed = TRUE

            AND (
                $2 = 'admin'

                OR (
                    $2 = 'teacher'
                    AND (
                        e.teacher_id = $1

                        OR (
                            ge.assignment_type = 'group'

                            AND EXISTS (
                                SELECT 1
                                FROM group_users gu_teacher
                                WHERE gu_teacher.group_id = ge.group_id
                                  AND gu_teacher.user_id = $1
                                  AND gu_teacher.role = 'teacher'
                            )

                            AND EXISTS (
                                SELECT 1
                                FROM group_users gu_student
                                WHERE gu_student.group_id = ge.group_id
                                  AND gu_student.user_id = a.student_id
                                  AND gu_student.role = 'student'
                            )
                        )
                    )
                )
            )

        GROUP BY
            a.id,
            a.student_id,
            a.finished_at,
            u.name,
            u.last_name,
            e.id,
            e.title,
            ge.assignment_type,
            g.id,
            g.name
    `;

    const countResult = await pool.query(
        `SELECT COUNT(*) AS total FROM (${query}) AS pending_exams`,
        [userId, role]
    );

    const totalItems = Number(countResult.rows[0].total);

    const result = await pool.query(
        `
        SELECT attempt_id, student_id, finished_at, student_name,
               student_last_name, exam_id, exam_title, assignment_type,
               group_id, group_name, pending_answers, pending_sections
        FROM (${query}) AS pending_exams
        ORDER BY finished_at ASC NULLS LAST, attempt_id ASC
        LIMIT $3 OFFSET $4
        `,
        [userId, role, limit, offset]
    );

    return {
        success: true,
        data: result.rows,
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit)
    };
};

const getAssignedExams = async (
    userId,
    role,
    itemsPerPage = 10,
    page = 1,
    orderBy = "name",
    groupId = null,
    search = "",
    onlyPending = false
) => {
    const pagination = normalizePagination({ page, itemsPerPage });
    page = pagination.page;
    const limit = pagination.itemsPerPage;
    const { offset } = pagination;

    const values = [userId, role];
    const conditions = [];

    const orderMap = {
        name: "exam_title ASC",
        name_desc: "exam_title DESC",
        date: "available_from ASC NULLS LAST",
        date_desc: "available_from DESC NULLS LAST",
        pending: "pending_students DESC, exam_title ASC",
        pending_asc: "pending_students ASC, exam_title ASC",
    };

    const ordered = orderMap[orderBy] || orderMap.name;

    // Buscar por título o grupo
    if (search?.trim()) {
        values.push(`%${search.trim()}%`);

        conditions.push(`
            (
                e.title ILIKE $${values.length}
                OR g.name ILIKE $${values.length}
            )
        `);
    }

    // Filtrar por grupo
    if (groupId !== null && groupId !== undefined && groupId !== "") {
        values.push(Number(groupId));
        conditions.push(`ge.group_id = $${values.length}`);
    }

    // Solo asignaciones con alumnos pendientes
    if (onlyPending) {
        conditions.push(`COALESCE(p.pending_students, 0) > 0`);
    }

    // Permisos y visibilidad de asignaciones
    conditions.push(`
        (
            $2 = 'admin'
            OR (
                $2 = 'teacher'
                AND (
                    e.teacher_id = $1

                    OR (
                        ge.assignment_type = 'group'
                        AND EXISTS (
                            SELECT 1
                            FROM group_users gu
                            WHERE gu.group_id = ge.group_id
                              AND gu.user_id = $1
                              AND gu.role = 'teacher'
                        )
                    )
                )
            )
        )
    `);

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const baseCTE = `
        WITH pending AS (
            SELECT
                a.group_exam_id,
                COUNT(DISTINCT a.student_id)::INTEGER
                    AS pending_students
            FROM exam_attempts a
            JOIN exam_answers ea
                ON ea.attempt_id = a.id
            JOIN exam_questions eq
                ON eq.attempt_id = a.id
               AND eq.question_id = ea.question_id
            JOIN questions q
                ON q.id = eq.question_id
            WHERE
                a.is_completed = TRUE
                AND q.section IN (3, 4)
                AND ea.review_status = 'pending'
            GROUP BY a.group_exam_id
        ),
        exam_data AS (
            SELECT
                ge.id AS group_exam_id,
                e.id AS exam_id,
                e.title AS exam_title,
                e.language,
                e.type AS exam_type,
                ge.assignment_type,
                ge.group_id,
                g.name AS group_name,
                ge.user_id AS assigned_user_id,
                ge.career_id,
                c.name AS career_name,
                ge.available_from,
                ge.available_until,
                ge.max_attempts,
                COALESCE(p.pending_students, 0)::INTEGER
                    AS pending_students
            FROM group_exams ge
            JOIN exams e
                ON e.id = ge.exam_id
            LEFT JOIN groups g
                ON g.id = ge.group_id
            LEFT JOIN pending p
                ON p.group_exam_id = ge.id
            LEFT JOIN careers c
                ON c.id = ge.career_id
            ${whereClause}
        )
    `;

    const dataQuery = `
        ${baseCTE}
        SELECT
            *,
            COUNT(*) OVER()::INTEGER AS total_items
        FROM exam_data
        ORDER BY ${ordered}
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
    `;

    const countQuery = `
        ${baseCTE}
        SELECT COUNT(*)::INTEGER AS total_items
        FROM exam_data
    `;

    const [dataResult, countResult] = await Promise.all([
        pool.query(dataQuery, [...values, limit, offset]),
        pool.query(countQuery, values),
    ]);

    const totalItems = countResult.rows[0].total_items;

    return {
        success: true,
        data: dataResult.rows.map(
            ({ total_items, ...exam }) => exam
        ),
        page,
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
    };
};

const getPendingQuestions = async (attemptId) => {
    const query = `
        SELECT 1
        FROM exam_answers eas
        
        JOIN questions q ON
            q.id = eas.question_id


        WHERE eas.attempt_id = $1 AND q.section IN (3,4) AND eas.review_status = 'pending'
        
    `
    const result = await pool.query(query, [attemptId])

    return result.rowCount;
}


const getExamDataByAttempt = async (attemptId) => {
    const query = `
        SELECT
            u.name,
            u.last_name,
            e.title,
            ea.started_at,
            ea.finished_at


        FROM exam_attempts ea

        JOIN users u
            ON u.id = ea.student_id
        JOIN group_exams ge
            ON ge.id = ea.group_exam_id
        JOIN exams e
            ON e.id = ge.exam_id
        WHERE ea.id = $1    
    `
    const result = await pool.query(query, [attemptId]);

    return result.rows[0];
}

module.exports = {
    getLastExam,
    getPendingReviews,
    getAssignedExams,
    getPendingQuestions,
    getExamDataByAttempt
}