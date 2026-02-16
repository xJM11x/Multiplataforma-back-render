
const getById = async (id) => {
    const result = await pool.query(
        'SELECT * FROM users WHERE id = $1',
        [id]
    );
    
    return result.rows[0];
}

const create = async (plate, name, email, password, lastName, role) => {
    const result = await pool.query(
        'INSERT INTO users (plate, name, email, password, last_name, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [plate, name, email, password, lastName, role]
    );

    return result.rows[0];
}

const getAllWithRole = async (role) => {
    const result = await pool.query(
        'SELECT * FROM users WHERE role = $1',
        [role]
    );

    return  result.rows[0];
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

    const allowedFields = [];


    for (const key in data){
        fields.push(`${key} = $${index}`);
        values.push(data[key]);
        index++;
    }

    values.push(id);

    const query = `
        UPDATE users
        SET ${fields.join(', ')}
        WHERE id $${index}
        RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
}


module.exports = {
  create,
  getAllWithRole,
  getById,
  getByPlate,
  update,
  disableUser
}
