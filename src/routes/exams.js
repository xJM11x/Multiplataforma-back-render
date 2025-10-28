const { Router } = require("express")
const { examsController } = require("../controllers")
const { checkHasTeacherPrivileges, checkUserToken } = require("../middlewares")

const router = Router()

router.post('/',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.generateToStudent
)

router.post('/groups/:id',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.generateToGroup
)

router.post('/create',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsController.createExam
)

router.post('/assign/student',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsController.assignExamToStudent
)

router.post('/assign/group',
    checkUserToken,
    checkHasTeacherPrivileges,
    examsController.assignExamToGroup
)

router.get('/exams/teacher',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getAllForTeacher
)

//Get all the exams for the student.
router.get('/exams/student', 
  checkUserToken,
  examsController.getAllForStudent
)

router.get('/exam/:id',
  checkUserToken,
  examsController.getByIdForStudent
)

router.get('/',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getAll
)

router.get('/:id',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.getById
)

router.put('/:id',
  checkUserToken,
  examsController.finish
)

router.get('/data/students/:id',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.studentsByExam
)

router.get('/data/group',
  checkUserToken,
  checkHasTeacherPrivileges,
  examsController.studentsByExamAndGroup
)

module.exports = router