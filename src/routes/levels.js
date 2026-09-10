const { Router } = require("express");
const { levelsController } = require("../controllers");
const { checkUserToken, checkHasAdminPrivileges } = require('../middlewares');

const router = Router()

/**
 * Obtener todos los niveles
 */
router.get('/',
    checkUserToken,
    checkHasAdminPrivileges,
    levelsController.getAll
)

router.post('/',
    checkUserToken,
    checkHasAdminPrivileges,
    levelsController.create
)

module.exports = router;