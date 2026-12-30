const pg = require('pg');
const { DB_USER, DB_HOST, DB_PASSWORD, DB_NAME, DB_PORT } = require('./config');

const pool = new pg.Pool({
    user: DB_USER,
    host: DB_HOST,
    password: DB_PASSWORD,
    database: DB_NAME,
    port: DB_PORT
});

pool.on('error', () => {
    console.error("Unexpected Error starting de Database");
});

module.exports = pool