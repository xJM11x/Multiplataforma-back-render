const { resourcesRepository, examRepository } = require("../repositories");
const { NotFoundError, BadRequestError } = require("../utils/errors");

const listenAudio = async (attemptId, audioId, studentId) => {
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

module.exports = {
    listenAudio
}