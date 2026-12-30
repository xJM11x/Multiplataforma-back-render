const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const routes = require('./routes/index.js');
const { CustomError } = require('./utils/errors.js');
const { allowedOrigins } = require('./config');
const app = express();

/////////////////// Middlewares ///////////////////

app.use(express.json()); // Hace que express pueda entender los archivos JSON que envia el cliente
app.use(cookieParser()); // Convierte las cookies en un objeto facil de leer, como si fueran propiedades de un objeto, sino aparece solo como texto plano
app.use(cors({
    origin: allowedOrigins,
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

    if (err.code === "23503") {
        return res.status(409).json({
            success: false,
            message: "This record is referenced by other data and cannot be deleted"
        });
    }

    if (err instanceof CustomError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            type: err.type
        });
    }
    
    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });

});

//////////////////////////////////////////////////

module.exports = app; // Exporta app para poder ser utilizado en los demas archivos