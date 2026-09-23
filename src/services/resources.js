const { resourcesRepository, examRepository } = require("../repositories");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const listenAudio = async (attemptId, audioId, studentId) => {
    if(!attemptId || !audioId){
        throw new NotFoundError("Resource not found!");
    }

    const attempt = examRepository.getExamAttempt(attemptId, studentId);

    if(!attempt){
        throw new NotFoundError('Exam not found!');
    }

    const audioListen = await resourcesRepository.updateAudio(attemptId, audioId);
    
    console.log(audioListen);

    if(audioListen.plays >= 2){
           
        throw new BadRequestError('Audio limit reached');        
    }    

    return {
        canPlay: true,
        plays: audioListen.plays
    };
}

const getResourceById = async (resourceId) => {
    if(!resourceId){
        throw new NotFoundError("Resource not found!");        
    }

    const resource = await resourcesRepository.getResourceById(resourceId);

    if(!resource){
        throw new NotFoundError("Resource not found");
    }

    return resource;
}

const getResourcesBySection = async (itemsPerPage, page, search, language, section) => {
    if(!section){
        throw new BadRequestError('Select a section');    
    }    

    const sections = await resourcesRepository.getResourcesBySection(itemsPerPage, page, search, language, section);

    return sections;
}

const editResource = async (id, type, title, readingText = "", file) => {
    if (type === "audio") {
        if (!file) {
            return res.status(400).json({
                message: "Audio file is required"
            });
        }

        audioUrl = `/audio/${file.filename}`;
    }
    console.log(audioUrl);
    
    const resource = await resourcesRepository.editResource(id, type, title, readingText, audioUrl);

    if(resource){
        return audioUrl;
    }
}

module.exports = {
    listenAudio,
    getResourcesBySection,
    getResourceById,
    editResource
}