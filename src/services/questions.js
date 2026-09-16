const { questionsRepository } = require("../repositories");

const getAll = async (itemsPerPage, page, search, language, section) => {
    return await questionsRepository.getAll(itemsPerPage, page, search, language, section);
}

const getQuestionsPerSection = async () => {
    return await questionsRepository.getQuestionsPerSection();
}

const editQuestion = async (id, data) => {    
    const edited = await questionsRepository.editQuestion(id, data);
    
    return edited;
}

module.exports = {
    getAll,
    getQuestionsPerSection,
    editQuestion
}