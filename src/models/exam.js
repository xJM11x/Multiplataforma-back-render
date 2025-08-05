const { Types, model, Schema } = require("mongoose");

const examSchema = new Schema({
    title: {
        type:String,
        unique:true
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
    student: {
        type: Types.ObjectId, //Only one student
        ref: 'User',
    },
    teacher: {
        type: Types.ObjectId,
        ref: 'User',
        required: true
    },
    score: {
        type: Number,
        default: 0
    },
    date: {
        type: Date,
        default: Date.now
    },
    isCompleted: {
        type: Boolean,
        default: false
    }
})

examSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v
    }
})

module.exports = model('Exam', examSchema);