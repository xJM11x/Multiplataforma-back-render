const { resourcesService } = require("../services");

const listenAudio = async (req, res, next) => {
    const { audioId, attemptId } = req.body;
    const { id: studentId } = req.user;

    try {                
        const audioListen = await resourcesService.listenAudio(attemptId, audioId, studentId);
        
        res.status(201).json(audioListen);
    }
    catch (error) {
        return res.status(400).json({ status: 400, message: error.message });
    }    
}

module.exports = {
    listenAudio
}