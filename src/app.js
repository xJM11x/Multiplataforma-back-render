const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const routes = require('./routes/index.js');
const app = express();

/////////////////// Middlewares ///////////////////

app.use(express.json()); // Hace que express pueda entender los archivos JSON que envia el cliente
app.use(cookieParser()); // Convierte las cookies en un objeto facil de leer, como si fueran propiedades de un objeto, sino aparece solo como texto plano
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));
// Permite trafico/peticiones

app.use('/api', routes);

app.use('/audio', express.static(path.join(__dirname, 'audios')));
app.use('/audio', express.static(path.join(__dirname, 'audiosAnswers')));

app.use((err, req, res, next) => {

    if (err.code === "23505") {
        return res.status(409).json({
            message: "The record already exists"
        });
    }
    
    res.status(err.statusCode || 500).json({
        error: true,
        message: err.message
    });

});

//////////////////////////////////////////////////

module.exports = app; // Exporta app para poder ser utilizado en los demas archivos