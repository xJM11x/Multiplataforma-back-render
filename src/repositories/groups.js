const pool = require("../db");


const create = async (name, career, teacher) => {    
    const result = await pool.query(
        'INSERT INTO groups (name, teacher_id, career_id) VALUES ($1, $2, $3) RETURNING *',
        [name, teacher, career]
    );

    return result.rows[0];    
}

const getAll = async (itemsPerPage, page, orderBy, search) => {
    const orderMap = {        
        "+name": "name ASC",
        "-name": "name DESC",        
    };

    let paramIndex = 1;
    let values = [];
    let filters = "";

    if (search) {
        filters += `
            WHERE (
                g.name ILIKE $${paramIndex} OR
                u.last_name ILIKE $${paramIndex} OR
                u.plate ILIKE $${paramIndex}
            )
        `;
        //4
    values.push(`%${search}%`);
        paramIndex++; //5
    }

    const ordered = orderMap[orderBy] || "name ASC";

    values.push(itemsPerPage);
    values.push(page);

    const query =  
    `SELECT
        g.*,
        (
            SELECT COUNT(*)
            FROM group_users gu
            JOIN groups g
                ON g.id = gu.group_id            
        ) AS total_students,
        CONCAT(u.name, ' ', u.last_name) AS teacher_name
        FROM groups g
        LEFT JOIN users u
            ON u.id = g.teacher_id
        ${filters}        
        ORDER BY ${ordered} 
        LIMIT $${paramIndex++} OFFSET ($${paramIndex} - 1) * $${paramIndex - 1}`;

    const result = await pool.query(
        query,
        values
    );

    return result.rows;
}

const getStudents = async (groupId, itemsPerPage, page, orderBy, search) => {
    const orderMap = {
        "lastname": "last_name ASC",
        "-lastname": "last_name DESC",
        "name": "name ASC",
        "-name": "name DESC",
        "plate": "plate ASC",
        "-plate": "plate DESC"
    };     
    const ordered = orderMap[orderBy] || "u.last_name ASC";
    const role = "student";
    let filters = "";
    let values = [groupId, itemsPerPage, page, role];

    if (search) {
        filters += `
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
            u.*
        FROM group_users gu
        JOIN users u
            ON gu.user_id = u.id                    
        WHERE gu.group_id = $1 
        AND gu.role = $4
        ${filters}
        ORDER BY ${ordered}
        LIMIT $2
        OFFSET ($3 - 1) * $2
    `;

    const result = await pool.query(query, values);

    return result.rows;
};

// Teacher id
const getById = async (id) => {

    const query = `
        SELECT 
            g.*,
            c.name AS career_name,
            (
                SELECT COUNT(*)
                FROM group_users gu
                JOIN groups g
                    ON g.id = gu.group_id
            ) AS total_students,
            CONCAT(u.name, ' ', u.last_name) AS teacher_name            
        FROM groups g
        JOIN users u
            ON g.teacher_id = u.id
        JOIN careers c
            ON g.career_id = c.id
        WHERE g.id = $1
    `;

    const result = await pool.query(
        query,
        [id]
    );
    
    return result.rows[0];
}

const getForTeacher = async (teacherId) => {
    const query =          
        `SELECT
            g.*,
            c.name AS career,
            (
                SELECT COUNT(*)
                FROM group_users gu
                JOIN groups g
                    ON g.id = gu.group_id
            ) AS total_students                        
            FROM groups g
            LEFT JOIN users u
                ON u.id = g.teacher_id                
            LEFT JOIN careers c
                ON c.id = g.career_id
            WHERE g.teacher_id = $1           
            ORDER BY name ASC`;

    const result = await pool.query(
        query,
        [teacherId]
    );

    return result.rows;
}

const checkStudentInGroup = async (user_id, group_id) => {
    const query = `
        SELECT EXISTS (
            SELECT 1
            FROM group_users
            WHERE user_id = $1
            AND group_id = $2
        ) AS exists
    `;
    
    const result = await pool.query(
        query,
        [user_id, group_id]
    );
    
    return result.rows[0];
}

const addUserToGroup = async (groupId, userId, role) => {
    const result = await pool.query(
        'INSERT INTO group_users (group_id, user_id, role) VALUES ($1, $2, $3) RETURNING *',
        [groupId, userId, role]
    );

    return result.rows[0];    
}

const removeStudent = async (groupId, userId) => {    
    const result = await pool.query(
        'DELETE FROM group_users WHERE group_id = $1 AND user_id = $2 RETURNING *',
        [groupId, userId]
    );

    if(result.rowCount === 0){
        return null;
    }

    return result.rows[0]; 
}

const changeTeacher = async (groupId, teacherId) => {
    const result = await pool.query(
        'UPDATE groups SET teacher_id = $1 WHERE id = $2 RETURNING *',
        [teacherId, groupId]
    );

    return result.rows[0];
}

const removeGroup = async (id) => {
    const result = await pool.query(
        'DELETE FROM groups WHERE id = $1 RETURNING *',
        [id]
    )
    return result.rows[0];
}

const getGroups = async () => {
    const result = await pool.query(
        'SELECT * FROM groups'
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
    getGroups
};