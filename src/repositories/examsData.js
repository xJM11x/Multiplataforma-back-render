const pool = require("../db");
const { normalizePagination } = require("../helpers/pagination");

// Informacion sobre los examenes ya contestados.

const getLastExam = async (userId, institutionId) => {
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
        AND ge.institution_id = $3
        AND ea.is_completed = TRUE
        AND e.is_active = TRUE
        AND e.language = $2

        ORDER BY ea.finished_at DESC
        LIMIT 1    
    `;

    
    
    const resultEnglish = await pool.query(
        query,
        [userId, "en", institutionId]
    )

    const resultFrench = await pool.query(
        query,
        [userId, "fr", institutionId]
    )

    return {
        english: resultEnglish.rows[0],
        french: resultFrench.rows[0]
    };
}    



/**
 * Examenes pendientes para que los maestros/admins revisen
 */
const getPendingReviews = async (userId, role, institutionId, page = 1, limit = 10) => {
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
            ge.institution_id = $3
            AND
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
        [userId, role, institutionId]
    );

    const totalItems = Number(countResult.rows[0].total);

    const result = await pool.query(
        `
        SELECT attempt_id, student_id, finished_at, student_name,
               student_last_name, exam_id, exam_title, assignment_type,
               group_id, group_name, pending_answers, pending_sections
        FROM (${query}) AS pending_exams
        ORDER BY finished_at ASC NULLS LAST, attempt_id ASC
        LIMIT $4 OFFSET $5
        `,
        [userId, role, institutionId, limit, offset]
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
    onlyPending = false,
    institutionId
) => {
    const pagination = normalizePagination({ page, itemsPerPage });
    page = pagination.page;
    const limit = pagination.itemsPerPage;
    const { offset } = pagination;

    const values = [userId, role, institutionId];
    const conditions = ["ge.institution_id = $3"];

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
    if (onlyPending === true || onlyPending === "true") {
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


const getExamDataByAttempt = async (attemptId, institutionId) => {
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
        WHERE ea.id = $1 AND ge.institution_id = $2
    `
    const result = await pool.query(query, [attemptId, institutionId]);

    return result.rows[0];
}

const isTeacherOfGroup = async (teacherId, groupId, institutionId) => {
    const result = await pool.query(
        `
        SELECT EXISTS (
            SELECT 1
            FROM group_users
            JOIN groups g ON g.id = group_users.group_id
            WHERE user_id = $1
              AND group_id = $2
              AND role = 'teacher'
              AND g.institution_id = $3
        ) AS is_teacher
        `,
        [teacherId, groupId, institutionId]
    );

    return result.rows[0].is_teacher;
};

const isGroupInCareer = async (groupId, careerId, institutionId) => {
    const result = await pool.query(
        `
        SELECT EXISTS (
            SELECT 1
            FROM groups g
            JOIN careers c ON c.id = g.career_id
            WHERE g.id = $1
              AND g.career_id = $2
              AND g.institution_id = $3
              AND c.institution_id = $3
        ) AS belongs_to_career
        `,
        [groupId, careerId, institutionId]
    );

    return result.rows[0].belongs_to_career;
};

const studentLevelScopeCtes = `
    WITH scoped_groups AS (
        SELECT
            g.id,
            g.name,
            g.career_id,
            c.name AS career_name
        FROM groups g
        LEFT JOIN careers c
            ON c.id = g.career_id
           AND c.institution_id = g.institution_id
        WHERE
            g.institution_id = $5
            AND
            ($2 = 'admin' OR EXISTS (
                SELECT 1
                FROM group_users gu_teacher
                WHERE gu_teacher.group_id = g.id
                  AND gu_teacher.user_id = $1
                  AND gu_teacher.role = 'teacher'
            ))
            AND ($3::INTEGER IS NULL OR g.id = $3)
            AND ($4::INTEGER IS NULL OR g.career_id = $4)
    ),
    student_rows AS (
        SELECT
            u.id,
            (
                SELECT ui.en_level
                FROM user_institutions ui
                WHERE ui.user_id = u.id AND ui.institution_id = $5
            ) AS en_level,
            (
                SELECT ui.fr_level
                FROM user_institutions ui
                WHERE ui.user_id = u.id AND ui.institution_id = $5
            ) AS fr_level,
            (
                SELECT ui.career_id
                FROM user_institutions ui
                WHERE ui.user_id = u.id
                  AND ui.institution_id = $5
            ) AS career_id,
            sg.id AS group_id
        FROM users u
        LEFT JOIN group_users gu_student
            ON gu_student.user_id = u.id
           AND gu_student.role = 'student'
        LEFT JOIN scoped_groups sg
            ON sg.id = gu_student.group_id
        WHERE
            EXISTS (
                SELECT 1
                FROM user_institutions ui
                WHERE ui.user_id = u.id
                  AND ui.institution_id = $5
                  AND ui.role = 'student'
                  AND ui.is_active = TRUE
            )
            AND u.is_active = TRUE
            AND (
                (
                    $2 = 'admin'
                    AND (
                        ($3::INTEGER IS NULL AND $4::INTEGER IS NULL)
                        OR sg.id IS NOT NULL
                        OR (
                            $3::INTEGER IS NULL
                            AND $4::INTEGER IS NOT NULL
                            AND (
                                SELECT ui.career_id
                                FROM user_institutions ui
                                WHERE ui.user_id = u.id
                                  AND ui.institution_id = $5
                            ) = $4
                        )
                    )
                )
                OR ($2 = 'teacher' AND sg.id IS NOT NULL)
            )
    ),
    scoped_students AS (
        SELECT
            id,
            en_level,
            fr_level
        FROM student_rows
        GROUP BY id, en_level, fr_level
    ),
    student_group_memberships AS (
        SELECT DISTINCT
            id AS student_id,
            en_level,
            fr_level,
            group_id
        FROM student_rows
        WHERE group_id IS NOT NULL
    )
`;

const getStudentLevels = async (userId, role, groupId = null, careerId = null, institutionId) => {
    const values = [userId, role, groupId, careerId, institutionId];

    const summariesQuery = `
        ${studentLevelScopeCtes},
        languages(language) AS (
            VALUES ('en'::TEXT), ('fr'::TEXT)
        ),
        level_values(level) AS (
            VALUES
                ('A1'::TEXT),
                ('A2'::TEXT),
                ('B1'::TEXT),
                ('B2'::TEXT),
                ('C1'::TEXT),
                ('C2'::TEXT),
                (NULL::TEXT)
        ),
        group_student_counts AS (
            SELECT group_id, COUNT(DISTINCT student_id)::INTEGER AS student_count
            FROM student_group_memberships
            GROUP BY group_id
        ),
        group_level_counts AS (
            SELECT
                sg.id AS group_id,
                sg.name AS group_name,
                sg.career_id,
                sg.career_name,
                COALESCE(gsc.student_count, 0)::INTEGER AS student_count,
                languages.language,
                level_values.level,
                COUNT(DISTINCT sgm.student_id)::INTEGER AS level_count
            FROM scoped_groups sg
            CROSS JOIN languages
            CROSS JOIN level_values
            LEFT JOIN group_student_counts gsc
                ON gsc.group_id = sg.id
            LEFT JOIN student_group_memberships sgm
                ON sgm.group_id = sg.id
               AND (
                    CASE
                        WHEN languages.language = 'en' THEN sgm.en_level
                        ELSE sgm.fr_level
                    END
                ) IS NOT DISTINCT FROM level_values.level
            GROUP BY
                sg.id,
                sg.name,
                sg.career_id,
                sg.career_name,
                gsc.student_count,
                languages.language,
                level_values.level
        ),
        total_student_count AS (
            SELECT COUNT(*)::INTEGER AS student_count
            FROM scoped_students
        ),
        total_level_counts AS (
            SELECT
                languages.language,
                level_values.level,
                COUNT(DISTINCT ss.id)::INTEGER AS level_count
            FROM languages
            CROSS JOIN level_values
            LEFT JOIN scoped_students ss
                ON (
                    CASE
                        WHEN languages.language = 'en' THEN ss.en_level
                        ELSE ss.fr_level
                    END
                ) IS NOT DISTINCT FROM level_values.level
            GROUP BY languages.language, level_values.level
        )
        SELECT
            'total'::TEXT AS scope,
            NULL::INTEGER AS group_id,
            NULL::TEXT AS group_name,
            NULL::INTEGER AS career_id,
            NULL::TEXT AS career_name,
            total_student_count.student_count,
            total_level_counts.language,
            total_level_counts.level,
            total_level_counts.level_count
        FROM total_level_counts
        CROSS JOIN total_student_count

        UNION ALL

        SELECT
            'group'::TEXT AS scope,
            group_id,
            group_name,
            career_id,
            career_name,
            student_count,
            language,
            level,
            level_count
        FROM group_level_counts
        ORDER BY scope, group_name NULLS FIRST, language, level NULLS LAST
    `;

    const summariesResult = await pool.query(summariesQuery, values);

    return { summaries: summariesResult.rows };
};

module.exports = {
    getLastExam,
    getPendingReviews,
    getAssignedExams,
    getPendingQuestions,
    getExamDataByAttempt,
    isTeacherOfGroup,
    isGroupInCareer,
    getStudentLevels
}