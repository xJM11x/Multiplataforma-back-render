require('dotenv').config()

const { PORT, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME, JWT_SECRET, JWT_REFRESH_SECRET } = process.env;

if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in the environment variables');
}
if (!DB_NAME) {
    throw new Error('DB_NAME is not defined in the environment variables');
}
if (!DB_PORT) {
    throw new Error('DB_PORT is not defined in the environment variables');
}
if (!DB_HOST) {
    throw new Error('DB_HOST is not defined in the environment variables');
}
if (!DB_PASSWORD) {
    throw new Error('DB_PASSWORD is not defined in the environment variables');
}
if (!DB_USER) {
    throw new Error('DB_USER is not defined in the environment variables');
}
if (!PORT) {
    throw new Error('PORT is not defined in the environment variables');
}
if (!JWT_SECRET){
    throw new Error('JWT_SECRET is not defined in the enviroment variables');
}
if (!JWT_REFRESH_SECRET){
    throw new Error('JWT_REFRESH_SECRET is not defined in the enviroment variables');
}

module.exports = {
    PORT,
    DB_USER,
    DB_PASSWORD,
    DB_HOST,
    DB_PORT,
    DB_NAME,
    JWT_SECRET,
    JWT_REFRESH_SECRET
}