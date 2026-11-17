const pool = require('../db');
const { BadRequestError } = require('../utils/errors');
const { normalizePagination } = require("../helpers/pagination");

const USER_PROFILE_COLUMNS = `
    id,
    plate,
    name,
    last_name,
    email,
    role,
    career_id,
    is_active,
    en_level,
    fr_level,
    created_at
`;

const getById = async (id) => {
    const result = await pool.query(
        `SELECT ${USER_PROFILE_COLUMNS} FROM users WHERE id = $1`,
        [id]
    );
    
    return result.rows[0];
}

const getCredentialsByEmail = async (email) => {
    const result = await pool.query(
        `SELECT ${USER_PROFILE_COLUMNS}, password FROM users WHERE email = $1`,
        [email]
    );

    return result.rows[0];
}

const create = async ({plate, name, email, password, lastName, role}) => {    
    const result = await pool.query(
        `INSERT INTO users (plate, name, email, password, last_name, role)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${USER_PROFILE_COLUMNS}`,
        [plate, name, email, password, lastName, role]
    );

    return result.rows[0];
}

const updateLevel = async (id, type, level) => {
    let column;
    
    if(type === "en"){
        column = "en_level"
    }
    else if(type === "fr"){
        column = "fr_level"
    }    
    else{
        throw BadRequestError("Unknown exam type");
    }

    await pool.query(
        'UPDATE users SET ' + column +' = $1 WHERE id = $2',
        [level, id]
    )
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

const getAllStudents = async (itemsPerPage, page, orderBy, status, groupId, teacherId, search) => {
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
    let values = [];
    let paramIndex = 1;

    // Status
    if (status === "true") {
        status = true;
    } else if (status === "false") {
        status = false;
    }

    if (isBoolean(status)) {
        filters += ` AND u.is_active = $${paramIndex++}`;
        values.push(status);
    }

    // Grupo
    if (groupId) {
        filters += `
            AND EXISTS (
                SELECT 1
                FROM group_users gu_filter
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
                WHERE gu_student.user_id = u.id
                  AND gu_student.role = 'student'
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
            u.role,
            u.career_id,
            u.is_active,
            u.en_level,
            u.fr_level,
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

        -- Grupos donde pertenece el alumno
        LEFT JOIN group_users gu_student
            ON gu_student.user_id = u.id
            AND gu_student.role = 'student'

        LEFT JOIN groups g
            ON g.id = gu_student.group_id

        -- Profesor de cada grupo
        LEFT JOIN group_users gu_teacher
            ON gu_teacher.group_id = g.id
            AND gu_teacher.role = 'teacher'

        LEFT JOIN users teacher
            ON teacher.id = gu_teacher.user_id

        WHERE u.role = 'student'

        ${filters}

        GROUP BY u.id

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
    search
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
    let values = [];
    let paramIndex = 1;

    // Status
    if (status === "true") {
        status = true;
    } else if (status === "false") {
        status = false;
    }

    if (isBoolean(status)) {
        filters += ` AND u.is_active = $${paramIndex++}`;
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
            u.role,
            u.career_id,
            u.is_active,
            u.en_level,
            u.fr_level,
            u.created_at,

            (
                SELECT COUNT(*)
                FROM group_users gu_students
                WHERE gu_students.user_id IN (
                    SELECT gu2.user_id
                    FROM group_users gu2
                    WHERE gu2.group_id IN (
                        SELECT gu3.group_id
                        FROM group_users gu3
                        WHERE gu3.user_id = u.id
                          AND gu3.role = 'teacher'
                    )
                    AND gu2.role = 'student'
                )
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

        LEFT JOIN group_users gu_teacher
            ON gu_teacher.user_id = u.id
            AND gu_teacher.role = 'teacher'

        LEFT JOIN groups g
            ON g.id = gu_teacher.group_id

        WHERE u.role IN ('teacher', 'admin')

        ${filters}

        GROUP BY u.id

        ORDER BY ${ordered}

        LIMIT $${limitParam}
        OFFSET ($${pageParam} - 1) * $${limitParam}
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

const getAllAdmins = async (itemsPerPage, page, orderBy, search) => {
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
    let values = [];
    let paramIndex = 1;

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
        SELECT ${USER_PROFILE_COLUMNS} FROM users
        WHERE role = 'admin' 
        ${filters}        
        ORDER BY ${ordered}
        LIMIT $${paramIndex++} OFFSET ($${paramIndex} - 1) * $${paramIndex - 1}
    `;

    const result = await pool.query(query, values);
    return result.rows;
};


const getByPlate = async (plate) => {
    const result = await pool.query(
        `SELECT ${USER_PROFILE_COLUMNS} FROM users WHERE plate = $1`,
        [plate]
    );

    return result.rows[0];    
}

const disableUser = async (id) => {
    const result = await pool.query(
        `UPDATE users SET is_active = false WHERE id = $1 RETURNING ${USER_PROFILE_COLUMNS}`,
        [id]
    );

    return result.rows[0];
}

const update = async (id, data) => {
    const fields = [];
    const values = [];
    let index = 1;

    const allowedFields = ["name","last_name", "email", "en_level", "fr_level"];

    for (const key in data){        
        if(allowedFields.includes(key) && data[key]){                    
            fields.push(`${key} = $${index}`);
            values.push(data[key]);
            index++;   
        }        
    }
    
    if(fields.length === 0){
        throw new Error("No fields to update");
    }

    values.push(id);        

    const query = `
        UPDATE users
        SET ${fields.join(', ')}
        WHERE id = $${index}
        RETURNING ${USER_PROFILE_COLUMNS}
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}


const getAllByRole = async (role) => {    

    let result
    if(role === "all"){
        result = await pool.query(
            `SELECT 
                id,
                plate,
                name,
                last_name,
                CONCAT(name, ' ', last_name) AS full_name
            FROM users 
                WHERE role IN ('teacher', 'admin')                
                AND is_active = true`        
        )
    }
    else{        
        result = await pool.query(
            `SELECT
                id,
                plate,
                name,
                last_name,
                CONCAT(name, ' ', last_name) AS full_name        
            FROM users WHERE role = $1 AND is_active = true`,
            [role]
        )       
    }

 
    return result.rows;
}

const isBoolean = (variable) => typeof variable === "boolean";


module.exports = {
  create,  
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
