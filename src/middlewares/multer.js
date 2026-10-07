const multer = require("multer");
const path = require("path");

const getExtensionByMimeType = (mimetype) => {
    const extensions = {
        "audio/webm": ".webm",
        "audio/ogg": ".ogg",
        "audio/wav": ".wav",
        "audio/x-wav": ".wav",
        "audio/mpeg": ".mp3",
        "audio/mp4": ".m4a",
        "audio/aac": ".aac"
    };

    return extensions[mimetype];
};

const generateFilename = (file) => {
    const extension = getExtensionByMimeType(file.mimetype);

    return `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
};

// =========================
// Resources
// =========================

const storageResource = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "src/audios/");
    },

    filename: (req, file, cb) => {
        const extension = getExtensionByMimeType(file.mimetype);

        if (!extension) {
            return cb(new Error("Invalid audio format"));
        }

        cb(null, generateFilename(file));
    }
});

// =========================
// Answers
// =========================

const storageAnswer = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "src/audiosAnswers/");
    },

    filename: (req, file, cb) => {
        const extension = getExtensionByMimeType(file.mimetype);

        if (!extension) {
            return cb(new Error("Invalid audio format"));
        }

        cb(null, generateFilename(file));
    }
});

// =========================
// Audio filter
// =========================

const audioFileFilter = (req, file, cb) => {
    const allowedTypes = [
        "audio/webm",
        "audio/ogg",
        "audio/wav",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp4",
        "audio/aac"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Invalid audio format"));
    }
};

// =========================
// Multer
// =========================

const uploadResource = multer({
    storage: storageResource,
    fileFilter: audioFileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

const uploadAnswer = multer({
    storage: storageAnswer,
    fileFilter: audioFileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

module.exports = {
    uploadAnswer,
    uploadResource
};