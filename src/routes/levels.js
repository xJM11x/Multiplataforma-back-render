const { Router } = require("express");
const { levelsController } = require("../controllers");
const { checkUserToken } = require('../middlewares');

const router = Router()

/**
 * Obtener todos los niveles
 */
router.get('/',
    checkUserToken,
    levelsController.getAll
)

router.post('/',
    checkUserToken,
    levelsController.create
)

module.exports = router;