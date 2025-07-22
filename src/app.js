const express = require('express');
const cors = require('cors');
const auth = require('./routes/auth.js')
const routes = require('./routes/index.js');
const cookieParser = require('cookie-parser');

const  app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use('/api', routes);
app.use('/auth', auth);

module.exports = app; // Export the app for use in other files
