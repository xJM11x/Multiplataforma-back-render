const app = require('./app');
const { PORT } = require('./config');
const connectDb = require('./database');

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

startServer(); // Start the server