const pickDefined = (source, fields) => {
    if (!source || typeof source !== "object") {
        return source;
    }

    return fields.reduce((result, field) => {
        if (Object.prototype.hasOwnProperty.call(source, field)) {
            result[field] = source[field];
        }

        return result;
    }, {});
};

const mapArray = (value, mapper) =>
    Array.isArray(value) ? value.map(mapper) : value;

module.exports = {
    pickDefined,
    mapArray
};
