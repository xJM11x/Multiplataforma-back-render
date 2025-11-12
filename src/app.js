const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const routes = require('./routes/index.js');

const  app = express();

app.use('/audios', express.static(path.join(__dirname, 'audios')));

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use('/api', routes);

// Request structure:
// Route -> maps endpoint and method ->
// Controller -> handles HTTP request/response ->
// Service -> contains the logic of the petition, calls Models ->
// Model -> interacts with the database

module.exports = app; // Export the app for use in other files
