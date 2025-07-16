const express = require('express')
const { PORT } = require('./config.js'); // Import the PORT from config.js
const connectDb = require('./database.js'); // Import the database connection function

const app = express() // Create an Express application


const startServer = async () => {
    try {
        await connectDb();
        app.listen(PORT, () => {
            console.log("Server is running on port", PORT)
        });
    }
    catch (error) {
        console.error("Failed to start the server:", error);
    }
}

app.get('/', (req, res) => {
    res.send('Hello, World!')
}) 

startServer(); // Start the server