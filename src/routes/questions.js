const { Router } = require("express");
const { checkUserToken, checkHasAdminPrivileges, checkHasTeacherPrivileges } = require('../middlewares');
const { questionsController } = require("../controllers");

const router = Router()

/**
 * Obtener todas las preguntas por seccion
 */
router.post('/',
    checkUserToken,
    checkHasTeacherPrivileges,
    questionsController.getAll
)

/**
 * Obtener todas las preguntas por seccion y recurso
 */
router.post('/sections',
    checkUserToken,
    checkHasTeacherPrivileges,
    questionsController.getBySectionAndResource
);

/**
 * Obtener el total de preguntas por seccion que existen
 */
router.get('/sections/all',
    checkUserToken,
    checkHasAdminPrivileges,
    questionsController.getQuestionsPerSection
)


/**
 * Editar una pregunta
 */
router.put('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    questionsController.editQuestion
)

router.post('/add',
    checkUserToken,
    checkHasAdminPrivileges,
    questionsController.addQuestion
)

/**
 * Obtener las preguntas que respondio el estudiante
 */
router.post('/answers',
    checkUserToken,
    checkHasTeacherPrivileges,
    questionsController.getStudentAnswers
);


module.exports = router;