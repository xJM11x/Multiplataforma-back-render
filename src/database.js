const mongoose = require('mongoose');
const { DB_URI } = require('./config'); 


const connectDb = async () => {
    try {
        await mongoose.connect(DB_URI);
        console.log("Connected to MongoDB successfully");
    }
    catch (error) {
        console.error("Error connecting to MongoDB:", error);
    }
}

module.exports = connectDb;