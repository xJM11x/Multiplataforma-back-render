const pool = require("../db");

const getAll = async () => {
    const result = await pool.query(
        'SELECT * FROM cefr_levels',
    )

    return result.rows;    
}

module.exports = {    
    getAll,    
}