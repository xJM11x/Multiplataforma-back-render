const { Router } = require("express");
const { levelsController } = require("../controllers");
const { checkUserToken, checkHasAdminPrivileges } = require('../middlewares');

const router = Router()
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");

router.use(checkUserToken, requireInstitutionAccess);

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