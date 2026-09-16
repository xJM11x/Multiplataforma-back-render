const { Router } = require("express");
const { checkUserToken, checkHasAdminPrivileges } = require('../middlewares');
const { questionsController } = require("../controllers");

const router = Router()

/**
 * Obtener todos los niveles
 */
router.post('/',
    checkUserToken,
    checkHasAdminPrivileges,
    questionsController.getAll
)

/**
 * Obtener el total de preguntas por seccion que existen
 */
router.get('/sections/all',
    checkUserToken,
    checkHasAdminPrivileges,
    questionsController.getQuestionsPerSection
)

router.put('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    questionsController.editQuestion
)

module.exports = router;