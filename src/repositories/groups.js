const pool = require("../db");


const create = async (name, career, teacher) => {    
    const result = await pool.query(
        'INSERT INTO groups (name, teacher_id, career_id) VALUES ($1, $2, $3) RETURNING *',
        [name, teacher, career]
    );

    return result.rows[0];    
}

const getAll = async (itemsPerPage, page, orderBy) => {
    const orderMap = {        
        "+name": "name ASC",
        "-name": "name DESC",        
    };
    
    const ordered = orderMap[orderBy] || "name ASC";

    const query =  `SELECT * FROM groups ORDER BY ${ordered} LIMIT $1 OFFSET ($2 - 1) * $1`;

    const result = await pool.query(
        query,
        [itemsPerPage, page]
    );

    return result.rows;
}

const getById = async (id) => {

    const query = `
        SELECT 
            g.*,
            CONCAT(u.name, ' ', u.last_name) AS teacher            
        FROM groups g
        JOIN users u
            ON g.teacher_id = u.id
        WHERE g.id = $1
    `;

    const result = await pool.query(
        query,
        [id]
    );
    
    return result.rows[0];
}

const getByTeacher = async (teacherId, itemsPerPage, page, orderBy) => {
    const orderMap = {        
        "name": "name ASC",
        "-name": "name DESC",        
    };
    
    const ordered = orderMap[orderBy] || "name ASC";

    const query =  `SELECT * FROM groups WHERE teacher_id = $3 ORDER BY ${ordered} LIMIT $1 OFFSET ($2 - 1) * $1`;

    const result = await pool.query(
        query,
        [itemsPerPage, page, teacherId]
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


module.exports = {
    create,
    getAll,
    getById,
    getByTeacher,
    checkStudentInGroup,
    addUserToGroup,
    changeTeacher,
    removeGroup,
    removeStudent
};