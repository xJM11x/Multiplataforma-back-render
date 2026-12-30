const { Router } = require("express");
const { checkUserToken, checkHasTeacherPrivileges } = require('../middlewares');
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");
const checkHasSuperAdminPrivileges = require("../middlewares/checkHasSuperAdminPrivileges");
const checkQuestionBankReadPrivileges = require("../middlewares/checkQuestionBankReadPrivileges");
const { questionsController } = require("../controllers");

const router = Router()

router.use(checkUserToken, requireInstitutionAccess);

/**
 * Obtener todas las preguntas por seccion
 */
router.post('/',
    checkUserToken,
    checkQuestionBankReadPrivileges,
    questionsController.getAll
)

/**
 * Obtener todas las preguntas por seccion y recurso
 */
router.post('/sections',
    checkUserToken,
    checkQuestionBankReadPrivileges,
    questionsController.getBySectionAndResource
);

/**
 * Obtener el total de preguntas por seccion que existen
 */
router.get('/sections/all',
    checkUserToken,
    checkQuestionBankReadPrivileges,
    questionsController.getQuestionsPerSection
)


/**
 * Editar una pregunta
 */
router.put('/:id',
    checkUserToken,
    checkHasSuperAdminPrivileges,
    questionsController.editQuestion
)

router.delete('/:id',
    checkUserToken,
    checkHasSuperAdminPrivileges,
    questionsController.deleteQuestion
)

router.delete('/:id/options/:optionId',
    checkUserToken,
    checkHasSuperAdminPrivileges,
    questionsController.deleteOption
)

router.post('/add',
    checkUserToken,
    checkHasSuperAdminPrivileges,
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