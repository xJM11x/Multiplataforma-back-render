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
    NODE_ENV,
    FRONTEND_URL,
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASSWORD,
    SMTP_FROM,
    SMTP_SECURE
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

const smtpPort = Number(SMTP_PORT || 587);
if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
    throw new Error('SMTP_PORT must be a valid TCP port');
}
if (SMTP_SECURE !== undefined && !['true', 'false'].includes(SMTP_SECURE.toLowerCase())) {
    throw new Error('SMTP_SECURE must be true or false');
}
if (Boolean(SMTP_USER) !== Boolean(SMTP_PASSWORD)) {
    throw new Error('SMTP_USER and SMTP_PASSWORD must be configured together');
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
    FRONTEND_URL: (FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, ''),
    smtp: {
        host: SMTP_HOST,
        port: smtpPort,
        user: SMTP_USER,
        password: SMTP_PASSWORD,
        from: SMTP_FROM,
        secure: SMTP_SECURE === undefined ? smtpPort === 465 : SMTP_SECURE.toLowerCase() === 'true'
    },
    allowedOrigins,
    authCookieOptions: {
        httpOnly: true,
        secure: cookieSecure,
        sameSite: cookieSameSite,
        path: '/'
    }
}