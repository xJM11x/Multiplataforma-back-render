const app = require('./app');
const {PORT} = require('./config/index.js');
const pool = require('./db.js');
const { checkExpiredSections } = require('./services/exams.js');

const startServer = async () => {
    try{
        await pool.query("SELECT 1");
        app.listen(PORT, () => {
            console.log("Server running on port", PORT)
        });
        checkExpiredSections().catch((error) => {
            console.error("Failed to process expired exam sections: ", error);
        });
        setInterval(() => {
            checkExpiredSections().catch((error) => {
                console.error("Failed to process expired exam sections: ", error);
            });
        }, 30000);
    }
    catch(error){
        console.error("Failed to start the server: ", error);
        process.exitCode = 1;
    }
}

startServer();