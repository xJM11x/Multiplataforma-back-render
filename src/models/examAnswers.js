const { model, Types } = require("mongoose");
const { Schema } = require("mongoose");

const examAnswersSchema = new Schema({
    exam: {
        type: Types.ObjectId,
        ref: 'Exam',
        required: true
    },
    student: {
        type: Types.ObjectId,
        ref: 'User',
        required: true        
    },
    score: {
        type: Number,
        default: 0
    },
    sectionScores: {
        type: Map,
        of: Number // ej: Preguntas correctas por seccion
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    questions: {
        type: [Types.ObjectId], //Array of questions
        ref: 'Question'        
    }
})

examAnswersSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v
    }
})

module.exports = model('ExamAnswers', examAnswersSchema);