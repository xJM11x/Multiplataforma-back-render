const pool = require("../db");

const add = async (name, institutionId) => {
    const result = await pool.query(
        'INSERT INTO careers (name, institution_id) VALUES ($1, $2) RETURNING id, name, is_active, institution_id',
        [name, institutionId]
    )    

    return result.rows[0];
}

const update = async (id, data, institutionId) => {
    const result = await pool.query(
        'UPDATE careers SET name = $1, is_active = $2 WHERE id = $3 AND institution_id = $4 RETURNING id, name, is_active, institution_id',
        [data?.name, data?.is_active, id, institutionId]
    )

    return result.rows[0];
}

const getById = async (id, institutionId) => {
    const result = await pool.query(
        'SELECT id, name, is_active FROM careers WHERE id = $1 AND institution_id = $2',
        [id, institutionId]
    )

    return result.rows[0];
}

const getAll = async (active, institutionId) => {
    let disabledQuery = 'WHERE institution_id = $1';
    if(active){       
       disabledQuery += ' AND is_active = TRUE';
    }

    const result = await pool.query(
        'SELECT id, name, is_active, institution_id FROM careers ' + disabledQuery,
        [institutionId]
    )

    return result.rows;    
}

const getInactives = async (institutionId) => {
    const result = await pool.query(
        'SELECT id, name, is_active, institution_id FROM careers WHERE is_active = FALSE AND institution_id = $1',
        [institutionId]
    )

    return result.rows;    
}

const remove = async (id, institutionId) => {
    const result = await pool.query(
        'UPDATE careers SET is_active = FALSE WHERE id = $1 AND institution_id = $2 RETURNING id, name, is_active, institution_id',
        [id, institutionId]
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