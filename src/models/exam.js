const { Types, model, Schema } = require("mongoose");

const examSchema = new Schema({
    title: {
        type:String,
    },
    language: {
        type: String,
        required: true,
        enum: {
            values: ['en', 'fr'],
            message: 'The value {VALUE} is not valid for language field'
        }
    },   
    questions: {
        type: [Types.ObjectId], //Array of questions
        ref: 'Question',
    },
    teacher: {
        type: Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type:String,
        required: true,
        enum: {
            values: ['normal','random'],
            message: 'The value {VALUE} is not valid for type field'
        }
    },
    date: {
        type: Date,
        default: Date.now
    },    
    sectionDistribution: {
        type: Map,
        of: Number,
        default: {} // ejemplo: { 1: 3, 2: 5, 5: 2 } es el numero de preguntas por seccion
    },
        max_time_seconds: {
        type: Number
    },
})

examSchema.index(
  { student: 1 },
  { unique: true, partialFilterExpression: { student: { $exists: true, $ne: null } } }
);

examSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v
    }
})

module.exports = model('Exam', examSchema);