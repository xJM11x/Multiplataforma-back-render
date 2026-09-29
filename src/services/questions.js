const { questionsRepository } = require("../repositories");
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
    if(data?.options.length < 4){
        throw new BadRequestError("You need add 4 options");
    }
    if(!data?.question || !data?.section || data?.section){
        throw new BadRequestError("Fill all the fields");
    }    

    const edited = await questionsRepository.editQuestion(id, data);
    
    return edited;
}

const addQuestion = async (data) => {    
    if(data?.options.length < 4){
        throw new BadRequestError("You need add 4 options");
    }
    if(!data?.question || !data?.section || !data?.type || !data?.language){
        throw new BadRequestError("Fill all the fields");
    }    

    var isCorrect = 0;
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

    const question = await questionsRepository.addQuestion(data);
    
    return question;
}

const getBySectionAndResource = async (itemsPerPage, page, search, resourceId) => {    
    const questions = await questionsRepository.getBySectionAndResource(itemsPerPage, page, search, resourceId);

    return questions;
}

module.exports = {
    getAll,
    getQuestionsPerSection,
    editQuestion,
    getBySectionAndResource,
    addQuestion
}