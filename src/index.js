const app = require('./app');
const {PORT} = require('./config/index.js');
const pool = require('./db.js');
const { checkExpiredAttempts } = require('./services/exams.js');

const startServer = async () => {
    try{
        await pool.query("SELECT 1");
        app.listen(PORT, () => {
            console.log("Server running on port", PORT)
        })
    }
    catch(error){
        console.error("Failed to start the server: ", error);
    }
}

startServer();

checkExpiredAttempts();
setInterval(checkExpiredAttempts, 30000);