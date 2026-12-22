const { questionsRepository, examRepository } = require("../repositories");
const { BadRequestError, NotFoundError } = require("../utils/errors");

const getAll = async (itemsPerPage, page, search, language, section) => {
    return await questionsRepository.getAll(itemsPerPage, page, search, language, section);
}

const getQuestionsPerSection = async () => {
    return await questionsRepository.getQuestionsPerSection();
}

const editQuestion = async (id, data) => {    
    if(!id){
        throw new NotFoundError("Question not found");
    }

    if(data?.section != 3 && data?.section != 4){
        var isCorrect = 0;

        if(data?.options.length < 4){
            throw new BadRequestError("You need add 4 options");
        }

        for(const option of data?.options){
            if(!option?.text){
                throw new BadRequestError("Option in a wrong format");
            }
            if(option?.is_correct){
                isCorrect = isCorrect + 1;
            }
        }

        if(isCorrect != 1){
            throw new BadRequestError("The questions must have one correct answer.");
        }
    }    


    if(!data?.question || !data?.section){
        throw new BadRequestError("Fill all the fields");
    }    

    const edited = await questionsRepository.editQuestion(id, data);
    
    return edited;
}

const deleteQuestion = async (id) => {
    const deleted = await questionsRepository.deleteQuestion(id);
    if (!deleted) {
        throw new NotFoundError("Question not found");
    }
    return deleted;
}

const deleteOption = async (questionId, optionId) => {
    const deleted = await questionsRepository.deleteOption(questionId, optionId);
    if (!deleted) {
        throw new NotFoundError("Answer option not found");
    }
    return deleted;
}

const addQuestion = async (data) => {    

    if(!data?.question || !data?.section || !data?.type || !data?.language){
        throw new BadRequestError("Fill all the fields");
    }    

    let question;

    if(data?.section != 3 && data?.section != 4){
        var isCorrect = 0;

        if(data?.options.length < 4){
            throw new BadRequestError("You need add 4 options");
        }

        for(const option of data?.options){
            if(!option?.text){
                throw new BadRequestError("Option in a wrong format");
            }
            if(option?.is_correct){
                isCorrect = isCorrect + 1;
            }
        }

        if(isCorrect != 1){
            throw new BadRequestError("The questions must have one correct answer.");
        }
        
        question = await questionsRepository.addMultipleAnswerQuestion(data);
    }
    else{
        question = await questionsRepository.addQuestion(data);
    }

    
    return question;
}

const getBySectionAndResource = async (itemsPerPage, page, search, resourceId) => {    
    const questions = await questionsRepository.getBySectionAndResource(itemsPerPage, page, search, resourceId);

    return questions;
}
 
const getStudentAnswers = async (attemptId, itemsPerPage, page, pendingAnswers, section, institutionId) => {
    const attempt = await examRepository.getExamAttemptById(attemptId, institutionId);

    if(!attempt){
        throw new NotFoundError("Exam not found");
    }

    const questions = await questionsRepository.getStudentAnswers(attemptId, itemsPerPage, page, pendingAnswers, section);

    return questions;
}


module.exports = {
    getAll,
    getQuestionsPerSection,
    editQuestion,
    deleteQuestion,
    deleteOption,
    getBySectionAndResource,
    addQuestion,
    getStudentAnswers
}