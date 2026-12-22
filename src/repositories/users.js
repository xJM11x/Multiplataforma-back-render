const pool = require('../db');
const { BadRequestError } = require('../utils/errors');
const { normalizePagination } = require("../helpers/pagination");

const USER_PROFILE_COLUMNS = `
    u.id,
    u.plate,
    u.name,
    u.last_name,
    u.email,
    u.created_at,
    (
        SELECT ugr.role
        FROM user_global_roles ugr
        WHERE ugr.user_id = u.id
        ORDER BY ugr.role
        LIMIT 1
    ) AS "globalRole"
`;

const getById = async (id, institutionId = null, teacherId = null) => {
    const query = institutionId === null
        ? `SELECT ${USER_PROFILE_COLUMNS} FROM users u WHERE u.id = $1`
        : `SELECT ${USER_PROFILE_COLUMNS}, ui.role, ui.career_id,
                  ui.is_active, ui.en_level, ui.fr_level
           FROM users u
           JOIN user_institutions ui ON ui.user_id = u.id
           WHERE u.id = $1
             AND ui.institution_id = $2
             AND ui.is_active = TRUE
             AND ($3::integer IS NULL OR u.id = $3 OR (
                 ui.role = 'student'
                 AND EXISTS (
                     SELECT 1
                     FROM group_users student_group
                     JOIN group_users teacher_group
                       ON teacher_group.group_id = student_group.group_id
                      AND teacher_group.user_id = $3
                      AND teacher_group.role = 'teacher'
                      AND teacher_group.institution_id = $2
                     WHERE student_group.user_id = u.id
                       AND student_group.role = 'student'
                       AND student_group.institution_id = $2
                 )
             ))`;
    const values = institutionId === null ? [id] : [id, institutionId, teacherId || null];
    const result = await pool.query(query, values);
    
    return result.rows[0];
}

const getCredentialsByEmail = async (email) => {
    const result = await pool.query(
        `SELECT ${USER_PROFILE_COLUMNS}, u.password
         FROM users u WHERE u.email = $1`,
        [email]
    );

    return result.rows[0];
}

const create = async ({plate, name, email, password, lastName, role}) => {
    const result = await pool.query(
        `WITH created AS (
            INSERT INTO users (plate, name, email, password, last_name)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, plate, name, last_name, email, created_at
         ),
         member AS (
            INSERT INTO user_institutions (user_id, institution_id, role)
            SELECT created.id, i.id, $6
            FROM created
            JOIN institutions i ON i.slug = 'initial-institution'
            ON CONFLICT (user_id, institution_id) DO NOTHING
            RETURNING user_id, role, career_id, is_active, en_level, fr_level
         )
         SELECT created.*, member.role, member.career_id, member.is_active,
                member.en_level, member.fr_level,
                (
                    SELECT ugr.role
                    FROM user_global_roles ugr
                    WHERE ugr.user_id = created.id
                    ORDER BY ugr.role
                    LIMIT 1
                ) AS "globalRole"
         FROM created JOIN member ON member.user_id = created.id`,
        [plate, name, email, password, lastName, role]
    );

    return result.rows[0];
}

const createInstitutionMember = async (
    { plate, name, email, password, lastName, role, careerId },
    institutionId
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        const userResult = await client.query(
            `INSERT INTO users (plate, name, email, password, last_name)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, plate, name, email, last_name, created_at`,
            [plate || null, name, email, password, lastName]
        );
        const user = userResult.rows[0];
        const membershipResult = await client.query(
            `INSERT INTO user_institutions
                (user_id, institution_id, role, career_id)
             VALUES ($1, $2, $3, $4)
             RETURNING role, career_id, is_active, en_level, fr_level`,
            [user.id, institutionId, role, careerId || null]
        );

        await client.query("COMMIT");
        return { ...user, ...membershipResult.rows[0] };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const addInstitutionMembership = async (
    userId,
    institutionId,
    { role, careerId }
) => {
    const result = await pool.query(
        `INSERT INTO user_institutions
            (user_id, institution_id, role, career_id, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (user_id, institution_id)
         DO UPDATE SET role = EXCLUDED.role,
                       career_id = EXCLUDED.career_id,
                       is_active = TRUE
         RETURNING user_id, institution_id, role, career_id, is_active`,
        [userId, institutionId, role, careerId || null]
    );

    return result.rows[0];
};

const updateLevel = async (id, type, level, institutionId) => {
    let column;
    
    if(type === "en"){
        column = "en_level"
    }
    else if(type === "fr"){
        column = "fr_level"
    }    
    else{
        throw new BadRequestError("Unknown exam type");
    }

    await pool.query(
        `UPDATE user_institutions SET ${column} = $1
         WHERE user_id = $2 AND institution_id = $3`,
        [level, id, institutionId]
    );
}

/*
const getAllWithRole = async (role, itemsPerPage, page, orderBy) => {
    const orderMap = {
        "lastname": "last_name ASC",
        "-lastname": "last_name DESC",
        "name": "name ASC",
        "-name": "name DESC",
        "plate": "plate ASC",
        "-plate": "plate DESC"
    };        

    const ordered = orderMap[orderBy] || "last_name ASC";

    const query =  `SELECT ${USER_PROFILE_COLUMNS} FROM users WHERE role = $1 ORDER BY ${ordered} LIMIT $2 OFFSET ($3 - 1) * $2`;

    const result = await pool.query(
        query,
        [role, itemsPerPage, page]
    );

    return result.rows;
}
*/

const getAllStudents = async (itemsPerPage, page, orderBy, status, groupId, teacherId, search, institutionId) => {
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
    let values = [institutionId];
    let paramIndex = 2;

    // Status
    if (status === "true") {
        status = true;
    } else if (status === "false") {
        status = false;
    }

    if (isBoolean(status)) {
        filters += ` AND ui.is_active = $${paramIndex++}`;
        values.push(status);
    }

    // Grupo
    if (groupId) {
        filters += `
            AND EXISTS (
                SELECT 1
                FROM group_users gu_filter
                JOIN groups g_filter
                    ON g_filter.id = gu_filter.group_id
                   AND g_filter.institution_id = $1
                WHERE gu_filter.user_id = u.id
                  AND gu_filter.group_id = $${paramIndex++}
                  AND gu_filter.role = 'student'
            )
        `;

        values.push(groupId);
    }

    // Profesor
    if (teacherId) {
        filters += `
            AND EXISTS (
                SELECT 1
                FROM group_users gu_student
                JOIN group_users gu_teacher
                    ON gu_teacher.group_id = gu_student.group_id
                    AND gu_teacher.role = 'teacher'
                    AND gu_teacher.institution_id = $1
                JOIN groups g_teacher
                    ON g_teacher.id = gu_teacher.group_id
                   AND g_teacher.institution_id = $1
                WHERE gu_student.user_id = u.id
                  AND gu_student.role = 'student'
                  AND gu_student.institution_id = $1
                  AND gu_teacher.user_id = $${paramIndex++}
            )
        `;

        values.push(teacherId);
    }

    // Search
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

    const limitParam = paramIndex++;
    const pageParam = paramIndex++;

    values.push(itemsPerPage);
    values.push(page);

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
            u.created_at,

            COALESCE(
                json_agg(
                    DISTINCT jsonb_build_object(
                        'teacher_id', teacher.id,
                        'name', teacher.name,
                        'last_name', teacher.last_name
                    )
                ) FILTER (WHERE teacher.id IS NOT NULL),
                '[]'
            ) AS teachers,

            COALESCE(
                json_agg(
                    DISTINCT jsonb_build_object(
                        'group_id', g.id,
                        'group_name', g.name
                    )
                ) FILTER (WHERE g.id IS NOT NULL),
                '[]'
            ) AS groups

        FROM users u
        JOIN user_institutions ui
            ON ui.user_id = u.id
           AND ui.institution_id = $1
           AND ui.role = 'student'

        -- Grupos donde pertenece el alumno
        LEFT JOIN group_users gu_student
            ON gu_student.user_id = u.id
            AND gu_student.role = 'student'
            AND gu_student.institution_id = $1

        LEFT JOIN groups g
            ON g.id = gu_student.group_id
            AND g.institution_id = $1

        -- Profesor de cada grupo
        LEFT JOIN group_users gu_teacher
            ON gu_teacher.group_id = g.id
            AND gu_teacher.role = 'teacher'
            AND gu_teacher.institution_id = $1

        LEFT JOIN users teacher
            ON teacher.id = gu_teacher.user_id

        WHERE TRUE

        ${filters}

        GROUP BY u.id, ui.role, ui.career_id, ui.is_active, ui.en_level, ui.fr_level

        ORDER BY ${ordered}

        LIMIT $${limitParam}
        OFFSET ($${pageParam} - 1) * $${limitParam}
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

const getAllTeachers = async (
    itemsPerPage,
    page,
    orderBy,
    status,
    groupId,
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
    let values = [institutionId];
    let paramIndex = 2;

    // Status
    if (status === "true") {
        status = true;
    } else if (status === "false") {
        status = false;
    }

    if (isBoolean(status)) {
        filters += ` AND ui.is_active = $${paramIndex++}`;
        values.push(status);
    }

    // Filtrar por grupo
    if (groupId) {
        filters += `
            AND EXISTS (
                SELECT 1
                FROM group_users gu_filter
                WHERE gu_filter.group_id = $${paramIndex++}
                  AND gu_filter.user_id = u.id
                  AND gu_filter.role = 'teacher'
                  AND gu_filter.institution_id = $1
            )
        `;

        values.push(groupId);
    }

    // Search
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

    const limitParam = paramIndex++;
    const pageParam = paramIndex++;

    values.push(itemsPerPage);
    values.push(page);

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
            u.created_at,

            (
                SELECT COUNT(DISTINCT gu_students.user_id)
                FROM group_users gu_teacher_count
                JOIN group_users gu_students
                    ON gu_students.group_id = gu_teacher_count.group_id
                   AND gu_students.role = 'student'
                   AND gu_students.institution_id = $1
                WHERE gu_teacher_count.user_id = u.id
                  AND gu_teacher_count.role = 'teacher'
                  AND gu_teacher_count.institution_id = $1
            ) AS total_students,

            COALESCE(
                json_agg(
                    DISTINCT jsonb_build_object(
                        'group_id', g.id,
                        'group_name', g.name
                    )
                ) FILTER (WHERE g.id IS NOT NULL),
                '[]'
            ) AS groups

        FROM users u
        JOIN user_institutions ui
            ON ui.user_id = u.id
           AND ui.institution_id = $1
           AND ui.role IN ('teacher', 'admin')

        LEFT JOIN group_users gu_teacher
            ON gu_teacher.user_id = u.id
            AND gu_teacher.role = 'teacher'
            AND gu_teacher.institution_id = $1

        LEFT JOIN groups g
            ON g.id = gu_teacher.group_id
            AND g.institution_id = $1

        WHERE TRUE

        ${filters}

        GROUP BY u.id, ui.role, ui.career_id, ui.is_active, ui.en_level, ui.fr_level

        ORDER BY ${ordered}

        LIMIT $${limitParam}
        OFFSET ($${pageParam} - 1) * $${limitParam}
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

const getAllAdmins = async (itemsPerPage, page, orderBy, search, institutionId) => {
    ({ page, itemsPerPage } = normalizePagination({ page, itemsPerPage }));
    const orderMap = {
        "lastname": "last_name ASC",
        "-lastname": "last_name DESC",
        "name": "name ASC",
        "-name": "name DESC",
        "plate": "plate ASC",
        "-plate": "plate DESC"
    };

    const ordered = orderMap[orderBy] || "last_name ASC";    

    let filters = "";
    let values = [institutionId];
    let paramIndex = 2;

    if (search) {
        filters += `
            AND (
                name ILIKE $${paramIndex} OR
                last_name ILIKE $${paramIndex} OR
                plate ILIKE $${paramIndex}
            )
        `;
        //4
        values.push(`%${search}%`); // Al tener porcentajes a los 2 lados hace que no tenga que ser igual y busca que pueda estar entre el valor buscado juan = juan lopez
        paramIndex++; //5
    }
        
    values.push(itemsPerPage);
    values.push(page);

    const query = `
        SELECT users.id, users.plate, users.name, users.last_name, users.email,
               ui.role, ui.is_active,
               (
                   SELECT ugr.role FROM user_global_roles ugr
                   WHERE ugr.user_id = users.id
                   ORDER BY ugr.role LIMIT 1
               ) AS "globalRole",
               ui.career_id,
               ui.en_level, ui.fr_level, users.created_at
        FROM users
        JOIN user_institutions ui
            ON ui.user_id = users.id AND ui.institution_id = $1
        WHERE EXISTS (
            SELECT 1 FROM user_institutions ui
            WHERE ui.user_id = users.id AND ui.institution_id = $1
              AND ui.role = 'admin'
              AND ui.is_active = TRUE
        )
        ${filters}        
        ORDER BY ${ordered}
        LIMIT $${paramIndex++} OFFSET ($${paramIndex} - 1) * $${paramIndex - 1}
    `;

    const result = await pool.query(query, values);
    return result.rows;
};


const getByPlate = async (plate, institutionId = null) => {
    const query = institutionId === null
        ? `SELECT ${USER_PROFILE_COLUMNS} FROM users u WHERE u.plate = $1`
        : `SELECT ${USER_PROFILE_COLUMNS}, ui.role, ui.career_id,
                  ui.is_active, ui.en_level, ui.fr_level
           FROM users u
           JOIN user_institutions ui ON ui.user_id = u.id
           WHERE u.plate = $1 AND ui.institution_id = $2 AND ui.is_active = TRUE`;
    const values = institutionId === null ? [plate] : [plate, institutionId];
    const result = await pool.query(query, values);

    return result.rows[0];    
}

const disableUser = async (id, institutionId) => {
    const result = await pool.query(
        `WITH disabled AS (
            UPDATE user_institutions
            SET is_active = FALSE
            WHERE user_id = $1 AND institution_id = $2
            RETURNING user_id
         )
         SELECT u.id, u.name
         FROM disabled d
         JOIN users u ON u.id = d.user_id`,
        [id, institutionId]
    );

    return result.rows[0];
}

const update = async (id, data, institutionId) => {
    if (!Object.keys(data).length) {
        throw new BadRequestError("At least one field is required");
    }

    const result = await pool.query(
        `WITH updated_user AS (
            UPDATE users u
            SET name = COALESCE($3, u.name),
                last_name = COALESCE($4, u.last_name),
                email = COALESCE($5, u.email)
            WHERE u.id = $1
              AND EXISTS (
                  SELECT 1 FROM user_institutions membership
                  WHERE membership.user_id = u.id
                    AND membership.institution_id = $2
                    AND membership.is_active = TRUE
              )
            RETURNING u.id, u.plate, u.name, u.last_name, u.email, u.created_at
         ),
         updated_membership AS (
            UPDATE user_institutions
            SET en_level = COALESCE($6, en_level),
                fr_level = COALESCE($7, fr_level),
                career_id = CASE WHEN $8::boolean THEN $9 ELSE career_id END,
                role = COALESCE($10, role)
            WHERE user_id = $1 AND institution_id = $2 AND is_active = TRUE
            RETURNING user_id, role, career_id, is_active, en_level, fr_level
         )
         SELECT u.id, u.plate, u.name, u.last_name, u.email, m.role,
                (
                    SELECT ugr.role FROM user_global_roles ugr
                    WHERE ugr.user_id = u.id
                    ORDER BY ugr.role LIMIT 1
                ) AS "globalRole",
                m.career_id, m.is_active, m.en_level, m.fr_level,
                u.created_at
         FROM updated_user u
         JOIN updated_membership m ON m.user_id = u.id`,
        [
            id,
            institutionId,
            data.name || null,
            data.last_name || null,
            data.email || null,
            data.en_level || null,
            data.fr_level || null,
            Object.prototype.hasOwnProperty.call(data, "career_id"),
            data.career_id || null,
            data.role || null
        ]
    );
    return result.rows[0];
}


const getAllByRole = async (role, institutionId) => {

    let result;
    if(role === "all"){
        result = await pool.query(
            `SELECT id, plate, name, last_name,
                    CONCAT(name, ' ', last_name) AS full_name
             FROM users u
             WHERE EXISTS (
                 SELECT 1 FROM user_institutions active_membership
                 WHERE active_membership.user_id = u.id
                   AND active_membership.institution_id = $1
                   AND active_membership.is_active = TRUE
             )
               AND EXISTS (
                   SELECT 1 FROM user_institutions ui
                   WHERE ui.user_id = u.id AND ui.institution_id = $1
                     AND ui.role IN ('teacher', 'admin')
                     AND ui.is_active = TRUE
               )`,
            [institutionId]
        );
    } else {
        result = await pool.query(
            `SELECT
                id,
                plate,
                name,
                last_name,
                CONCAT(name, ' ', last_name) AS full_name        
            FROM users u
            WHERE EXISTS (
                SELECT 1 FROM user_institutions ui
                WHERE ui.user_id = u.id AND ui.institution_id = $2
                  AND ui.role = $1
                  AND ui.is_active = TRUE
            )`,
            [role, institutionId]
        )       
    }

    return result.rows;
}

const isBoolean = (variable) => typeof variable === "boolean";


module.exports = {
  create,  
  createInstitutionMember,
  addInstitutionMembership,
  getById,
  getCredentialsByEmail,
  getByPlate,
  update,
  disableUser,
  getAllStudents,
  getAllTeachers,
  getAllAdmins,
  getAllByRole,
  updateLevel
}
