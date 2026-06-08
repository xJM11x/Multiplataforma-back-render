const { Router } = require("express")
const { examsController } = require("../controllers")
const { checkHasTeacherPrivileges, checkUserToken } = require("../middlewares")

const router = Router()

router.post('/create',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsController.createExam
)

router.post('/groups',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.assignExamToGroup
)

router.post('/student',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.assignToStudent
)


/* Logica del examen: 
  Obtiene examenes -> pasa los datos a generateToStudent para generar las preguntas
  -> genera un examAttempt -> Obtiene preguntas de cierta cantidad
  -> llama a finish cuando termina y se califica


  Todos los examenes del alumno, que tiene asignados 
*/ 
router.get('/exams/student', 
  checkUserToken,
  examsController.getAllForStudent
)

// Asignan las preguntas al estudiante
router.post('/exam/student/:examId',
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

// Checa esta, esta bien mal hecha (TODOOOO)
router.put('/finish/:attemptId',
  checkUserToken,
  examsController.finish
)

// Resolver pregunta
router.put('/question/answer',
  checkUserToken,
  examsController.answerQuestion
)

module.exports = router;