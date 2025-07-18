import app from './app.js';
import config from './config/index.js'; // Import the PORT from config.js
import connectDb from './database.js'; // Import the database connection function

const startServer = async () => {
    try {
        await connectDb();
        app.listen(config.PORT, () => {
            console.log("Server is running on port", config.PORT)
        });
    }
    catch (error) {
        console.error("Failed to start the server:", error);
    }
}

startServer(); // Start the server