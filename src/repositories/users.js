const pool = require('../db');

const getById = async (id) => {
    const result = await pool.query(
        'SELECT * FROM users WHERE id = $1',
        [id]
    );
    
    return result.rows[0];
}

const getByEmail = async (email) => {
    const result = await pool.query(
        'SELECT * FROM users WHERE email = $1',
        [email]
    );

    return result.rows[0];
}

const create = async ({plate, name, email, password, lastName, role}) => {    
    const result = await pool.query(
        'INSERT INTO users (plate, name, email, password, last_name, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [plate, name, email, password, lastName, role]
    );

    return result.rows[0];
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

    const query =  `SELECT * FROM users WHERE role = $1 ORDER BY ${ordered} LIMIT $2 OFFSET ($3 - 1) * $2`;    

    const result = await pool.query(
        query,
        [role, itemsPerPage, page]
    );

    return result.rows;
}
*/

const getAllStudents = async (itemsPerPage, page, orderBy, status, groupId, teacherId, search) => {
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

    
    if(status === "true"){
        status = true;
    }
    else if(status === "false"){
        status = false;
    }

    if(isBoolean(status)){
        if(status === false){
            filters += ` AND u.is_active IS NOT TRUE`;
        }   
        else{
            filters += ` AND u.is_active = $${paramIndex++}`; //1
            values.push(status);     
        }      
    }    


    if (groupId) {
        filters += ` AND g.id = $${paramIndex++}`; //2
        values.push(groupId);
    }

    if (teacherId) {
        filters += ` AND u2.id = $${paramIndex++}`; //3
        values.push(teacherId);
    }

    if (search) {
        filters += `
            AND (
                u.name ILIKE $${paramIndex} OR
                u.last_name ILIKE $${paramIndex} OR
                u.plate ILIKE $${paramIndex}
            )
        `;
        //4
        values.push(`%${search}%`); // Al tener porcentajes a los 2 lados hace que no tenga que ser igual y busca que pueda estar entre el valor buscado juan = juan lopez
        paramIndex++; //5
    }
    
    values.push(itemsPerPage);
    values.push(page);

    const query = `
        SELECT
            u.*,
            json_agg(
                json_build_object(
                    'teacher_id', u2.id,
                    'name', u2.name,
                    'last_name', u2.last_name
                )
            ) AS teachers,
            json_agg(
                json_build_object(
                    'group_id', g.id,
                    'group_name', g.name
                )
            ) AS groups
        FROM users u
        LEFT JOIN group_users gu ON gu.user_id = u.id
        LEFT JOIN groups g ON g.id = gu.group_id
        LEFT JOIN users u2 ON u2.id = g.teacher_id
        WHERE u.role = 'student' ${filters}
        GROUP BY u.id
        ORDER BY ${ordered}
        LIMIT $${paramIndex++} OFFSET ($${paramIndex} - 1) * $${paramIndex - 1}
    `;

    const result = await pool.query(query, values);
    return result.rows;
};



const getAllTeachers = async (itemsPerPage, page, orderBy, status, groupId, search) => {    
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

    if(status === "true"){
        status = true;
    }
    else if(status === "false"){
        status = false;
    }

    if(isBoolean(status)){
        if(status === false){
            filters += ` AND u.is_active IS NOT TRUE`;
        }   
        else{
            filters += ` AND u.is_active = $${paramIndex++}`; //1
            values.push(status);     
        }      
    }    


    if (groupId) {
        filters += ` AND g.id = $${paramIndex++}`; //2
        values.push(groupId);
    }

    if (search) {
        filters += `
            AND (
                u.name ILIKE $${paramIndex} OR
                u.last_name ILIKE $${paramIndex} OR
                u.plate ILIKE $${paramIndex}
            )
        `;
        //4
        values.push(`%${search}%`); // Al tener porcentajes a los 2 lados hace que no tenga que ser igual y busca que pueda estar entre el valor buscado juan = juan lopez
        paramIndex++; //5
    }
        
    values.push(itemsPerPage);
    values.push(page);

    const query = `
        SELECT
            u.*,            
            (
                SELECT COUNT(*)
                FROM group_users gu2
                JOIN groups g2 ON g2.id = gu2.group_id
                WHERE g2.teacher_id = u.id
            ) AS total_students,
            json_agg(
                json_build_object(
                    'group_id', g.id,
                    'group_name', g.name
                )
            ) AS groups
        FROM users u        
        LEFT JOIN groups g 
            ON g.teacher_id = u.id        
        WHERE u.role IN ('teacher', 'admin')
        ${filters}
        GROUP BY u.id
        ORDER BY ${ordered}
        LIMIT $${paramIndex++} OFFSET ($${paramIndex} - 1) * $${paramIndex - 1}
    `;

    const result = await pool.query(query, values);
    return result.rows;
};


const getAllAdmins = async (itemsPerPage, page, orderBy, search) => {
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
        SELECT * FROM users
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
        'SELECT * FROM users WHERE plate = $1',
        [plate]
    );

    return result.rows[0];    
}

const disableUser = async (id) => {
    const result = await pool.query(
        'UPDATE users SET is_active = false WHERE id = $1 RETURNING *',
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
        RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}


const getAllByRole = async (role) => {    

    let result
    if(role === "all"){
        result = await pool.query(
            `SELECT * FROM users 
                WHERE role IN ('teacher', 'admin')                
                AND is_active = true`        
        )
    }
    else{        
        result = await pool.query(
            'SELECT * FROM users WHERE role = $1 AND is_active = true',
            [role]
        )       
    }

 
    return result.rows;
}

const isBoolean = (variable) => typeof variable === "boolean";


module.exports = {
  create,  
  getById,
  getByEmail,
  getByPlate,
  update,
  disableUser,
  getAllStudents,
  getAllTeachers,
  getAllAdmins,
  getAllByRole
}
