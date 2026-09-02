const pool = require("../db");

const add = async (name) => {
    const result = await pool.query(
        'INSERT INTO careers (name) VALUES ($1) RETURNING *',
        [name]
    )    

    return result.rows[0];
}

const getById = async (id) => {
    const result = await pool.query(
        'SELECT * FROM careers WHERE id = $1',
        [id]
    )

    return result.rows[0];
}

const getAll = async () => {
    const result = await pool.query(
        'SELECT * FROM careers WHERE is_active = TRUE',
    )

    return result.rows;    
}

const getInactives = async () => {
    const result = await pool.query(
        'SELECT * FROM careers WHERE is_active = FALSE',
    )

    return result.rows;    
}

const remove = async (id) => {
    const result = await pool.query(
        'UPDATE careers SET is_active = FALSE WHERE id = $1 RETURNING *',
        [id]
    )

    return result.rows[0];
}

module.exports = {
    add,
    getAll,
    remove,
    getById,
    getInactives
}