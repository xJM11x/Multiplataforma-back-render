const pool = require("../db");
const { normalizePagination } = require("../helpers/pagination");


const create = async (name, career, institutionId) => {
    const result = await pool.query(
        'INSERT INTO groups (name, career_id, institution_id) VALUES ($1, $2, $3) RETURNING id, name, career_id',
        [name, career, institutionId]
    );

    return result.rows[0];    
}

const getByIdAndTeacher = async (id, teacherId, institutionId) => {
    const query = `
        SELECT 
            g.id,
            g.name,
            g.career_id,
            CONCAT(u.name, ' ', u.last_name) AS teacher_name

        FROM groups g

        JOIN group_users gu
            ON gu.group_id = g.id
            AND gu.user_id = $2
            AND gu.role = 'teacher'

        JOIN users u
            ON u.id = gu.user_id

        JOIN user_institutions ui
            ON ui.user_id = u.id
           AND ui.institution_id = g.institution_id
           AND ui.role = 'teacher'
           AND ui.is_active = TRUE

        WHERE g.id = $1
          AND g.institution_id = $3
    `;

    const result = await pool.query(query, [id, teacherId, institutionId]);

    return result.rows[0];
};

const getAll = async (itemsPerPage, page, orderBy, search, institutionId) => {
    ({ page, itemsPerPage } = normalizePagination({ page, itemsPerPage }));

    const orderMap = {
        "+name": "g.name ASC",
        "-name": "g.name DESC",
    };

    let paramIndex = 2;
    let values = [institutionId];
    let filters = "";

    if (search) {
        filters = `
            AND (
                g.name ILIKE $${paramIndex} OR
                u.last_name ILIKE $${paramIndex} OR
                u.plate ILIKE $${paramIndex}
            )
        `;

        values.push(`%${search}%`);
        paramIndex++;
    }

    const ordered = orderMap[orderBy] || "g.name ASC";

    values.push(itemsPerPage);
    const limitParam = paramIndex++;

    values.push(page);
    const pageParam = paramIndex++;

    const query = `
        SELECT
            g.id,
            g.name,
            g.career_id,

            (
                SELECT COUNT(*)
                FROM group_users gu_students
                WHERE gu_students.group_id = g.id
                  AND gu_students.role = 'student'
            ) AS total_students,
            c.name AS career,

            CONCAT(u.name, ' ', u.last_name) AS teacher_name

        FROM groups g

        LEFT JOIN group_users gu_teacher
            ON gu_teacher.group_id = g.id
            AND gu_teacher.role = 'teacher'

        LEFT JOIN users u
            ON u.id = gu_teacher.user_id

        LEFT JOIN careers c
            ON g.career_id = c.id

        WHERE g.institution_id = $1
        ${filters}

        ORDER BY ${ordered}

        LIMIT $${limitParam}
        OFFSET ($${pageParam} - 1) * $${limitParam}
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

const getStudents = async (
    groupId,
    itemsPerPage,
    page,
    orderBy,
    search,
    institutionId
) => {
    ({ page, itemsPerPage } = normalizePagination({ page, itemsPerPage }));

    const orderMap = {
        "lastname": "u.last_name ASC",
        "-lastname": "u.last_name DESC",
        "name": "u.name ASC",
        "-name": "u.name DESC",
        "plate": "u.plate ASC",
        "-plate": "u.plate DESC"
    };

    const ordered = orderMap[orderBy] || "u.last_name ASC";

    let filters = "";
    let values = [groupId, itemsPerPage, page, institutionId];

    if (search) {
        filters = `
            AND (
                u.name ILIKE $5 OR
                u.last_name ILIKE $5 OR
                u.plate ILIKE $5
            )
        `;

        values.push(`%${search}%`);
    }

    const query = `
        SELECT 
            u.id,
            u.plate,
            u.name,
            u.last_name,
            u.email,
            ui.role,
            ui.career_id,
            ui.is_active,
            ui.en_level,
            ui.fr_level,
            u.created_at
        FROM group_users gu

        JOIN groups g
            ON g.id = gu.group_id
           AND g.institution_id = $4

        JOIN users u
            ON u.id = gu.user_id

        JOIN user_institutions ui
            ON ui.user_id = u.id
           AND ui.institution_id = g.institution_id
           AND ui.role = 'student'
           AND ui.is_active = TRUE

        WHERE gu.group_id = $1
          AND gu.role = 'student'

        ${filters}

        ORDER BY ${ordered}

        LIMIT $2
        OFFSET ($3 - 1) * $2
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

// Teacher id
const getById = async (id, institutionId) => {

    const query = `
        SELECT 
            g.id,
            g.name,
            g.career_id,

            c.name AS career_name,

            (
                SELECT COUNT(*)
                FROM group_users gu_students
                WHERE gu_students.group_id = g.id
                  AND gu_students.role = 'student'
            ) AS total_students,

            CONCAT(u.name, ' ', u.last_name) AS teacher_name

        FROM groups g

        LEFT JOIN careers c
            ON c.id = g.career_id

        LEFT JOIN group_users gu_teacher
            ON gu_teacher.group_id = g.id
            AND gu_teacher.role = 'teacher'

        LEFT JOIN users u
            ON u.id = gu_teacher.user_id

        WHERE g.id = $1
          AND g.institution_id = $2
    `;

    const result = await pool.query(query, [id, institutionId]);

    return result.rows[0];
};

const getForTeacher = async (teacherId, institutionId) => {

    const query = `
        SELECT
            g.id,
            g.name,
            g.career_id,

            c.name AS career,

            (
                SELECT COUNT(*)
                FROM group_users gu_students
                WHERE gu_students.group_id = g.id
                  AND gu_students.role = 'student'
            ) AS total_students

        FROM groups g

        JOIN group_users gu_teacher
            ON gu_teacher.group_id = g.id
            AND gu_teacher.user_id = $1
            AND gu_teacher.role = 'teacher'

        LEFT JOIN careers c
            ON c.id = g.career_id

        WHERE g.institution_id = $2
        ORDER BY g.name ASC
    `;

    const result = await pool.query(
        query,
        [teacherId, institutionId]
    );

    return result.rows;
};

const checkStudentInGroup = async (userId, groupId) => {

    const query = `
        SELECT EXISTS (
            SELECT 1
            FROM group_users
            WHERE user_id = $1
              AND group_id = $2
              AND role = 'student'
        ) AS exists
    `;

    const result = await pool.query(
        query,
        [userId, groupId]
    );

    return result.rows[0];
};

const addUserToGroup = async (groupId, userId, role, institutionId) => {
    const result = await pool.query(
        'INSERT INTO group_users (group_id, user_id, role, institution_id) VALUES ($1, $2, $3, $4) RETURNING group_id, user_id, role, joined_at',
        [groupId, userId, role, institutionId]
    );

    return result.rows[0];    
}

const removeStudent = async (groupId, userId) => {    
    const result = await pool.query(
        'DELETE FROM group_users WHERE group_id = $1 AND user_id = $2 RETURNING group_id, user_id, role, joined_at',
        [groupId, userId]
    );

    if(result.rowCount === 0){
        return null;
    }

    return result.rows[0]; 
}

const changeTeacher = async (groupId, teacherId, institutionId) => {

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Quitar el rol de teacher al profesor anterior
        await client.query(
            `
            UPDATE group_users
            SET role = 'student'
            WHERE group_id = $1
              AND role = 'teacher'
            `,
            [groupId]
        );

        // Verificar si el nuevo profesor ya pertenece al grupo
        const existing = await client.query(
            `
            SELECT group_id, user_id, role, joined_at
            FROM group_users
            WHERE group_id = $1
              AND user_id = $2
            `,
            [groupId, teacherId]
        );

        let result;

        if (existing.rowCount > 0) {

            result = await client.query(
                `
                UPDATE group_users
                SET role = 'teacher'
                WHERE group_id = $1
                  AND user_id = $2
                RETURNING group_id, user_id, role, joined_at
                `,
                [groupId, teacherId]
            );

        } else {

            result = await client.query(
                `
                INSERT INTO group_users (
                    group_id,
                    user_id,
                    role,
                    institution_id
                )
                VALUES ($1, $2, 'teacher', $3)
                RETURNING group_id, user_id, role, joined_at
                `,
                [groupId, teacherId, institutionId]
            );
        }

        await client.query('COMMIT');

        return result.rows[0];

    } catch (error) {

        await client.query('ROLLBACK');
        throw error;

    } finally {
        client.release();
    }
};

const removeGroup = async (id, institutionId) => {
    const result = await pool.query(
        'DELETE FROM groups WHERE id = $1 AND institution_id = $2 RETURNING id, name, career_id',
        [id, institutionId]
    )
    return result.rows[0];
}

const getGroups = async (institutionId) => {
    const result = await pool.query(
        'SELECT id, name, career_id FROM groups WHERE institution_id = $1',
        [institutionId]
    )
    return result.rows;
}

module.exports = {
    create,
    getAll,
    getById,
    getForTeacher,
    checkStudentInGroup,
    addUserToGroup,
    changeTeacher,
    removeGroup,
    removeStudent,
    getStudents,
    getGroups,
    getByIdAndTeacher
};