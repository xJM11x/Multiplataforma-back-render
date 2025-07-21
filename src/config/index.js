require('dotenv').config()

const { DB_URI, PORT, JWT_SECRET } = process.env;

if(!DB_URI) {
    throw new Error('MONGODB_URI is not defined in the environment variables');
}
if (!PORT) {
    throw new Error('PORT is not defined in the environment variables');
}
if(!JWT_SECRET){
    throw new Error('JWT_SECRET is not defined in the enviroment variables');
}

module.exports = {
    DB_URI,
    PORT,
    JWT_SECRET
}