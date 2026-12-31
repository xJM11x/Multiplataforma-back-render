const pg = require('pg');
const { DB_URL } = require('./config');

const pool = new pg.Pool({
    connectionString: DB_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.on('error', (err) => {
    console.error("Unexpected Database Error:", err);
});

module.exports = pool;