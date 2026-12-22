const { questionsService } = require("../services");
const { BadRequestError } = require("../utils/errors");
const {
    toQuestionStatsListResponseDto,
    toPaginatedQuestionResponseDto
} = require("../dtos/question/question.mapper");
const {
    toCreateQuestionInputDto,
    toUpdateQuestionInputDto
} = require("../dtos/question/question.input.dto");

/**
 * Endpoint para obtener usuarios paginados
 * 
 * Query params:
 * ?page=1
 * ?itemsPerPage=10
 */
const getAll = async (req, res, next) => {
    const {        
        itemsPerPage = 10,
        page = 1,
    } = req.query;

    const { search, language, section } = req.body || {};    

    try {
        const questions = await questionsService.getAll(itemsPerPage, page, search, language, section);
        res.json(toPaginatedQuestionResponseDto(questions));
    }
    catch(error) {
        next(error);
    }

}

const getQuestionsPerSection = async (req, res, next) => {
    try{
        const questions = await questionsService.getQuestionsPerSection();
        res.json(toQuestionStatsListResponseDto(questions));
    }
    catch(error){
        next(error);        
    }
}

const getBySectionAndResource = async (req, res, next) => {
    try{
        const {
            itemsPerPage = 10,
            page = 1,
        } = req.query;

        const { search, resourceId } = req.body || {};

        const questions = await questionsService.getBySectionAndResource(itemsPerPage, page, search, resourceId);
        res.json(toPaginatedQuestionResponseDto(questions));
    }
    catch(error){
        next(error);
    }
}

/*
const create = async (req, res) => {
    try{
        const { data, type } = req.body;
        //const levels = await levelsService.editLevels(type, data);
        res.json(levels);
    }
    catch(error) {
        return res.status(400).json({ status: 400, message: error.message })
    }
}
    */


/**
 * Edita las pregunta, deberia regresar si se realio el cambio o no
 * @param {*} req 
 * @param {*} res 
 * @param {*} next 
 */
const editQuestion = async (req, res, next) =>  {
    try {
        const {id} = req.params;        

        const { question, type, description, section, options } =
            toUpdateQuestionInputDto(req?.body);

        const status = await questionsService.editQuestion(id, { question, type, description, section, options });

        if(status?.id){
            res.json({message: "Change was successfully"})
        }        
        else{
            throw new BadRequestError("Error updating question");
        }        
    }
    catch(error){
        next(error);
    }
}

const deleteQuestion = async (req, res, next) => {
    try {
        const deleted = await questionsService.deleteQuestion(req.params.id);
        res.status(200).json({ id: deleted.id, message: "Question deleted" });
    } catch (error) {
        next(error);
    }
};

const deleteOption = async (req, res, next) => {
    try {
        const deleted = await questionsService.deleteOption(
            req.params.id,
            req.params.optionId
        );
        res.status(200).json({ id: deleted.id, message: "Answer option deleted" });
    } catch (error) {
        next(error);
    }
};

const addQuestion = async (req, res, next) =>  {
    try {
        const {
            question,
            language,
            type,
            description,
            section,
            options,
            resourceId
        } = toCreateQuestionInputDto(req?.body);

        const status = await questionsService.addQuestion({ question, language, type, description, section, options, resourceId });

        if(status?.id){
            res.json({message: "Question added successfully"})
        }        
        else{
            throw new BadRequestError("Error updating question");
        }        
    }
    catch(error){
        next(error);
    }
}

const getStudentAnswers = async (req, res, next) => {
    try{
        const {
            itemsPerPage = 10,
            page = 1,
        } = req.query;

        const { attemptId, pendingAnswers, section } = req.body || {};

        const questions = await questionsService.getStudentAnswers(attemptId, itemsPerPage, page, pendingAnswers, section, req.institutionId);
        res.json(toPaginatedQuestionResponseDto(questions));
    }
    catch(error){
        next(error);
    }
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