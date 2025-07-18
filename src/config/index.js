import 'dotenv/config';

const { DB_URI, PORT } = process.env;

if(!DB_URI) {
    throw new Error('MONGODB_URI is not defined in the environment variables');
}
if (!PORT) {
    throw new Error('PORT is not defined in the environment variables');
}

export default {
    PORT,
    DB_URI
};