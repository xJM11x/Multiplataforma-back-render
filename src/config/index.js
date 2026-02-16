require('dotenv').config()

const { PORT, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME } = process.env;

if (!PORT || DB_USER || DB_PASSWORD || DB_HOST || DB_PORT || DB_NAME || JWT_SECRET) {
    throw new Error('A variable is not defined in the environment variables');
}

module.exports = {
    PORT,
    DB_USER,
    DB_PASSWORD,
    DB_HOST,
    DB_PORT,
    DB_NAME,
    JWT_SECRET
}