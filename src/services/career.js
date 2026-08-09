const { careerRepository } = require("../Repositories");
const { NotFoundError } = require("../utils/errors");

const add = async (name) => {
    return await careerRepository.add(name);
}

const getAll = async () => {
    return await careerRepository.getAll();
}

const remove = async (id) => {
    const removed = await careerRepository.remove(id);

    if (!removed){
        throw new NotFoundError('Career not found!');
    }

    return await removed;
}


module.exports = {
    add,
    getAll,
    remove
}