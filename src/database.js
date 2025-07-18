import { connect } from 'mongoose';
import config from './config/index.js'; 

const connectDb = async () => {
    try {
        await connect(config.DB_URI);
        console.log("Connected to MongoDB successfully");
    }
    catch (error) {
        console.error("Error connecting to MongoDB:", error);
    }
}

export default connectDb;