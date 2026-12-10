const pool = require("../db");

const add = async (name) => {
    const result = await pool.query(
        'INSERT INTO careers (name) VALUES ($1) RETURNING id, name, is_active',
        [name]
    )    

    return result.rows[0];
}

const update = async (id, data) => {
    const result = await pool.query(
        'UPDATE careers SET name = $1, is_active = $2 WHERE id = $3 RETURNING id, name, is_active',
        [data?.name, data?.is_active, id]
    )

    return result.rows[0];
}

const getById = async (id) => {
    const result = await pool.query(
        'SELECT id, name, is_active FROM careers WHERE id = $1',
        [id]
    )

    return result.rows[0];
}

const getAll = async (active) => {    
    let disabledQuery = '';
    if(active){       
       disabledQuery = 'WHERE is_active = TRUE';
    }

    const result = await pool.query(
        'SELECT id, name, is_active FROM careers ' + disabledQuery,
    )

    return result.rows;    
}

const getInactives = async () => {
    const result = await pool.query(
        'SELECT id, name, is_active FROM careers WHERE is_active = FALSE',
    )

    return result.rows;    
}

const remove = async (id) => {
    const result = await pool.query(
        'UPDATE careers SET is_active = FALSE WHERE id = $1 RETURNING id, name, is_active',
        [id]
    )

    return result.rows[0];
}

module.exports = {
    add,
    getAll,
    remove,
    getById,
    getInactives,
    update
}