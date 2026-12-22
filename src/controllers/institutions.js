const { institutionsRepository } = require("../repositories");
const { BadRequestError, NotFoundError } = require("../utils/errors");

const getMine = async (req, res, next) => {
    try {
        const institutions = await institutionsRepository.getForUser(req.user.id);
        res.status(200).json(institutions);
    } catch (error) {
        next(error);
    }
};

const getAll = async (req, res, next) => {
    try {
        const institutions = await institutionsRepository.getAll();
        res.status(200).json(institutions);
    } catch (error) {
        next(error);
    }
};

const create = async (req, res, next) => {
    const slug = String(req.body?.slug || "")
        .trim()
        .toLowerCase();
    const name = String(req.body?.name || "").trim();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || name.length < 2) {
        return next(new BadRequestError("A valid slug and institution name are required"));
    }

    try {
        const institution = await institutionsRepository.create({ slug, name });
        res.status(201).json(institution);
    } catch (error) {
        next(error);
    }
};

const update = async (req, res, next) => {
    const slug = req.body?.slug === undefined
        ? undefined
        : String(req.body.slug).trim().toLowerCase();
    const name = req.body?.name === undefined
        ? undefined
        : String(req.body.name).trim();

    if (
        (slug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
        || (name !== undefined && name.length < 2)
        || (slug === undefined && name === undefined)
    ) {
        return next(new BadRequestError("Provide a valid slug or institution name"));
    }

    try {
        const institution = await institutionsRepository.update(
            req.params.id,
            { slug, name }
        );
        if (!institution) {
            throw new NotFoundError("Institution not found");
        }
        res.status(200).json(institution);
    } catch (error) {
        next(error);
    }
};

const deactivate = async (req, res, next) => {
    try {
        const institution = await institutionsRepository.deactivate(req.params.id);
        if (!institution) {
            throw new NotFoundError("Institution not found");
        }
        res.status(200).json(institution);
    } catch (error) {
        next(error);
    }
};

module.exports = { getMine, getAll, create, update, deactivate };
