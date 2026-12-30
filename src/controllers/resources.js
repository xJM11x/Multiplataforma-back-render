const { resourcesService } = require("../services");
const {
    toResourceResponseDto,
    toResourceListResultDto,
    toResourceMutationResponseDto,
    toAudioListenResponseDto
} = require("../dtos/resource/resource.mapper");

const listenAudio = async (req, res, next) => {
    try {                
        const { audioId, attemptId } = req.body;
        const { id: studentId } = req.user;

        const audioListen = await resourcesService.listenAudio(
            attemptId,
            audioId,
            studentId,
            req.institutionId
        );
        
        res.status(201).json(toAudioListenResponseDto(audioListen));
    }
    catch (error) {
        next(error)        
    }    
}



/**
 * Endpoint para obtener los audios/textos por seccion e idioma
 * 
 * Query params:
 * ?page=1
 * ?itemsPerPage=10
 */
const getResourcesBySection = async (req, res, next) => {    
    try{
        const {        
            itemsPerPage = 10,
            page = 1,
        } = req.query;
        const { search, language, section } = req.body || {};
        
        const resources = await resourcesService.getResourcesBySection(itemsPerPage, page, search, language, section);

        res.status(200).json(toResourceListResultDto(resources));
    }
    catch(error){
        next(error);
    }    
}


const getResourceById = async (req, res, next) => {
    try{
        const { resourceId } = req.params;
        
        const resource = await resourcesService.getResourceById(resourceId);
        res.status(200).json(toResourceResponseDto(resource));
    }
    catch(error){
        next(error);
    }
}

const editResource = async (req, res, next) => {
    try {        
        const { id } = req.params;
        const { type, title, reading_text } = req.body;

        const resource = await resourcesService.editResource( id, type, title, reading_text, req.file );
        
        res.status(200).json(toResourceMutationResponseDto(resource));


    } catch (error) {
        next(error);
    }
};

const addResource = async (req, res, next) => {
    try {        
        const { type, title, reading_text, section, language } = req.body;

        const resource = await resourcesService.addResource( type, title, reading_text, req.file, section, language );
        
        res.status(201).json(toResourceMutationResponseDto(resource));


    } catch (error) {
        next(error);
    }
};

const deleteResource = async (req, res, next) => {
    try {
        const resource = await resourcesService.deleteResource(req.params.id);
        res.status(200).json({ id: resource.id, message: "Resource deleted" });
    } catch (error) {
        next(error);
    }
};


module.exports = {
    listenAudio,
    getResourcesBySection,
    getResourceById,
    editResource,
    addResource,
    deleteResource
}