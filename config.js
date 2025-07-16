require('dotenv').config();

const {
    PORT = process.env.PORT ?? 3000,
    DB_URI = process.env.MONGODB_URI ?? 'mongodb://localhost:27017/' 
} = process.env;

if(!DB_URI) {
    throw new Error('MONGODB_URI is not defined in the environment variables');
}
if (!PORT) {
    throw new Error('PORT is not defined in the environment variables');
}

module.exports = {
    PORT,
    DB_URI
};