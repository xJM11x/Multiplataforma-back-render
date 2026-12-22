const { institutionsRepository } = require("../repositories");

const getMine = async (req, res, next) => {
    try {
        const institutions = await institutionsRepository.getForUser(req.user.id);
        res.status(200).json(institutions);
    } catch (error) {
        next(error);
    }
};

module.exports = { getMine };
