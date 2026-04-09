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


module.exports = {
  create,
  getAllWithRole,
  getById,
  getByEmail,
  getByPlate,
  update,
  disableUser  
}
