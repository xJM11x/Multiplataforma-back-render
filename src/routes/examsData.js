const { Router } = require("express")
const { checkUserToken, checkHasTeacherPrivileges } = require("../middlewares");
const { examsDataController } = require("../controllers");

const router = Router()
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");

router.use(checkUserToken, requireInstitutionAccess);

/**
 *  Obtener del ultimo examen contestado
 */
router.get('/last-exams',
    checkUserToken,
    examsDataController.getLastExam    
)

router.get('/pending-reviews',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsDataController.getPendingReviews
)

/**
 * Información de los niveles de los estudiantes
 * por grupo y carrera
 */
router.get('/student-levels',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsDataController.getStudentLevels
)


router.post('/assigned-exams',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsDataController.getAssignedExams
)


router.get('/exam/:attemptId',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsDataController.getExamDataByAttempt
)

module.exports = router;