const { Router } = require("express")
const { examsController } = require("../controllers")
const { checkHasTeacherPrivileges, checkUserToken, checkHasAdminPrivileges } = require("../middlewares")
const upload = require("../middlewares/multer");
const checkHasSuperAdminPrivileges = require("../middlewares/checkHasSuperAdminPrivileges");

const router = Router()
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");

router.use(checkUserToken, requireInstitutionAccess);

/**
 * Crear examen
 */
router.post('/create',
    checkUserToken,
    checkHasAdminPrivileges,
    examsController.createExam
)

/**
 * Asignar examen a un grupo
 */
router.post('/assign/groups',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.assignExamToGroup
)

/**
 * Asignar examen a un estudiante
 */
router.post('/assign/student',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.assignToStudent
)

/**
 * Asignar examen (Solo admins)
 */
router.post('/assign',
  checkUserToken,
  checkHasAdminPrivileges,
  examsController.assignTo
)



/* Logica del examen: 
  Obtiene examenes -> pasa los datos a generateToStudent para generar las preguntas
  -> genera un examAttempt -> Obtiene preguntas de cierta cantidad
  -> llama a finish cuando termina y se califica


  Todos los examenes del alumno, que tiene asignados 
*/ 
/**
 * Obtener los examen de un alumno
 */
router.get('/exams/student', 
  checkUserToken,
  examsController.getAllForStudent
)


// Examenes completados
router.get('/exams/student/completed',
  checkUserToken,
  examsController.getCompletedExams
);

// Generan las preguntas al estudiante
router.post('/exam/student/:groupExamId',
  checkUserToken,
  examsController.generateToStudent
)

router.get('/exam/questions/:attemptId',
  checkUserToken,
  examsController.getQuestionsForStudent
)

// Todos los examenes
router.get('/',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getAll
)

// Obtener examen por id
router.get('/:id',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getById
)

router.put('/:id',
  checkUserToken,
  checkHasAdminPrivileges,
  examsController.updateExam
)

router.delete('/:id',
  checkUserToken,
  checkHasSuperAdminPrivileges,
  examsController.deactivateExam
)

// Obtener todos los examenes del maestro
router.get('/exams/teacher',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getAllForTeacher
)

// Obtener informacion de los examenes de los estudiantes estudiantes por id
router.post('/data/students/:id',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.studentsByExam
)


//Examenes por grupo
router.get('/data/group/:groupId',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getByGroup
)

// Resolver pregunta
router.put('/question/answer',
  checkUserToken,
  upload.uploadAnswer.single("audio"),
  examsController.answerQuestion
)

// Empezar seccion
router.post(
    "/exam-attempts/:attemptId/sections/:section/start",
    checkUserToken,
    examsController.startSection
);

router.post(
  '/qualify',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.qualifyQuestion
)

module.exports = router;