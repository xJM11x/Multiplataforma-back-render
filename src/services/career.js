const { careerRepository } = require("../repositories");
const { NotFoundError } = require("../utils/errors");

const add = async (name, institutionId) => {
    return await careerRepository.add(name, institutionId);
}

/***
 * Obtener todas las carreras
 * @param {boolean} active - Indica si se deben obtener las carreras deshabilitadas o no
 */
const getAll = async (active, institutionId) => {
    return await careerRepository.getAll(active, institutionId);
}

const update = async (id, data, institutionId) => {
    return await careerRepository.update(id, data, institutionId);
}

const remove = async (id, institutionId) => {
    const removed = await careerRepository.remove(id, institutionId);

    if (!removed){
        throw new NotFoundError('Career not found!');
    }

    return await removed;
}


module.exports = {
    add,
    getAll,
    remove,
    update
}