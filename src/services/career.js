const { careerRepository } = require("../repositories");
const { NotFoundError } = require("../utils/errors");

const add = async (name) => {
    return await careerRepository.add(name);
}

/***
 * Obtener todas las carreras
 * @param {boolean} active - Indica si se deben obtener las carreras deshabilitadas o no
 */
const getAll = async (active) => {
    return await careerRepository.getAll(active);
}

const update = async (id, data) => {
    return await careerRepository.update(id, data);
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
    remove,
    update
}