const { resourcesRepository, examRepository } = require("../repositories");
const { checkLanguage } = require("../utils/check");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const listenAudio = async (attemptId, audioId, studentId, institutionId) => {
    if(!attemptId || !audioId){
        throw new NotFoundError("Resource not found!");
    }

    const attempt = await examRepository.getExamAttempt(attemptId, studentId, institutionId);

    if(!attempt){
        throw new NotFoundError('Exam not found!');
    }

    const audioListen = await resourcesRepository.updateAudio(attemptId, audioId);    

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

    const resource = await resourcesRepository.getResourceById(id);

    if(!resource){
        throw new NotFoundError("Resource not found");
    }
    

    let audioUrl = resource.url;
    if (type === "audio") {
        if (file) {
            audioUrl = `/audio/${file.filename}`;
        }        
    }
    
    const newResource = await resourcesRepository.editResource(id, type, title, readingText, audioUrl);

    if(newResource && audioUrl){
        return {
            url: audioUrl,
            status: "Succesfull"
        };
    }
    
    return {
        status: "Succesfull"
    }
}

const addResource = async (type, title, readingText = "", file, section, language) => {
    if(!checkLanguage(language)){
        throw new BadRequestError("Select a correct language");
    }
    let audioUrl = "";
    if (type === "audio") {
        if (!file) {
            throw new BadRequestError("Audio file is required");
        }

        audioUrl = `/audio/${file.filename}`;
    }    
    const resource = await resourcesRepository.addResource(type, title, readingText, audioUrl, section, language);

    if(resource && audioUrl){
        return {
            url: audioUrl,
            status: "Succesfull"
        };
    }
    
    return {
        status: "Succesfull"
    }
}

const deleteResource = async (resourceId) => {
    const deleted = await resourcesRepository.deleteResource(resourceId);
    if (!deleted) {
        throw new NotFoundError("Resource not found");
    }
    return deleted;
}


module.exports = {
    listenAudio,
    getResourcesBySection,
    getResourceById,
    editResource,
    addResource,
    deleteResource
}