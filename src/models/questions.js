const { Schema, model } = require('mongoose');

const questionSchema = new Schema({
    language: {
        type: String,
        required: true,
        enum: {
            values: ['en','fr'],
            message: 'The value {VALUE} is not valid for language field'
        }
    },
    question: {
        type:String,
        required: true
    },
    answers: {
        type: Map,
        of: String,
    },
    textAnswer: {
        type:String        
    },
    correct_answer: {
        type: String,
    },
    section: {
        type: Number,
        required: true,
        enum: [1,2,3,4,5] //1: Listening, 2: Grammar, 3:Writing, 4: Reading, 5:speaking
    },
    level: {
        type:Number, 
        enum: [1,2,3,4,5] //A1, A2, B1, B2, C1
    },
    set: { // Para las preguntas que compartan algun recurso(texto o audio) y hacer set de preguntas
        type: String,
        index: true
    },
    audio_url: { // Audio del listening
        type: String
    },    
    image_url:{
        type: String
    },
    // Para el Writing
    min_words: {
        type: Number
    },
    max_words: {
        type: Number
    },
})


questionSchema.set('toJSOn', {
    transform: (doc, ret) => {
        delete ret.__v
        delete ret.correct_answer
    }
})

module.exports = model('Question', questionSchema);