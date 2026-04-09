const { careerRepositorie } = require("../repositories");
const { NotFoundError } = require("../utils/errors");

const add = async (name) => {
    return await careerRepositorie.add(name);
}

const getAll = async () => {
    return await careerRepositorie.getAll();
}

const remove = async (id) => {
    const removed = await careerRepositorie.remove(id);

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