const express = require('express');
const cors = require('cors');
const login = require('./routes/login.js')
const routes = require('./routes/index.js');

const  app = express();

app.use(express.json());
app.use(cors());

app.use('/api', routes);
app.use('/auth', login);

module.exports = app; // Export the app for use in other files
