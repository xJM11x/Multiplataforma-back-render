require('dotenv').config()

const {
    PORT,
    DB_USER,
    DB_PASSWORD,
    DB_HOST,
    DB_PORT,
    DB_NAME,
    JWT_SECRET,
    JWT_REFRESH_SECRET,
    FRONTEND_ORIGINS,
    FRONTEND_ORIGIN,
    COOKIE_SAME_SITE,
    COOKIE_SECURE,
    NODE_ENV
} = process.env;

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
if (!JWT_REFRESH_SECRET){
    throw new Error('JWT_REFRESH_SECRET is not defined in the enviroment variables');
}

const allowedOrigins = (FRONTEND_ORIGINS || FRONTEND_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
const cookieSameSite = (COOKIE_SAME_SITE || 'lax').toLowerCase();
const cookieSecure = COOKIE_SECURE === undefined
    ? NODE_ENV === 'production'
    : COOKIE_SECURE.toLowerCase() === 'true';

if (COOKIE_SECURE !== undefined && !['true', 'false'].includes(COOKIE_SECURE.toLowerCase())) {
    throw new Error('COOKIE_SECURE must be true or false');
}
if (!allowedOrigins.length) {
    throw new Error('At least one frontend origin must be configured');
}
if (!['strict', 'lax', 'none'].includes(cookieSameSite)) {
    throw new Error('COOKIE_SAME_SITE must be strict, lax, or none');
}
if (cookieSameSite === 'none' && !cookieSecure) {
    throw new Error('COOKIE_SECURE must be true when COOKIE_SAME_SITE is none');
}

module.exports = {
    PORT,
    DB_USER,
    DB_PASSWORD,
    DB_HOST,
    DB_PORT,
    DB_NAME,
    JWT_SECRET,
    JWT_REFRESH_SECRET,
    allowedOrigins,
    authCookieOptions: {
        httpOnly: true,
        secure: cookieSecure,
        sameSite: cookieSameSite,
        path: '/'
    }
}