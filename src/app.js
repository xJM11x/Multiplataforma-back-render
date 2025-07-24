const express = require('express');
const listEndpoints = require('express-list-endpoints')
const cors = require('cors');
const cookieParser = require('cookie-parser');

const auth = require('./routes/auth.js')
const routes = require('./routes/index.js');

const  app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use('/api', routes);
app.use('/auth', auth);

listEndpoints(routes).forEach(route => {
    route.methods.forEach(method => {
        console.log(`- ${method.toUpperCase()}   \t/api${route.path}`)
    })
})

listEndpoints(auth).forEach(route => {
    route.methods.forEach(method => {
        console.log(`- ${method.toUpperCase()}   \t/auth${route.path}`)
    })
})


module.exports = app; // Export the app for use in other files
