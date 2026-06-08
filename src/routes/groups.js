const { Router } = require("express");
const { checkUserToken, checkHasAdminPrivileges, checkValidations, checkHasTeacherPrivileges } = require('../middlewares');
const { body } = require('express-validator');
const { groupsController } = require("../controllers");

const router = Router();

router.post("/create", 
    checkUserToken,
    checkHasAdminPrivileges,
    body('name').trim().isLength({ min: 2 }).withMessage('Group name must be at least 2 characters long'),
    body('career').trim().isLength({ min: 1 }).withMessage('Career must be at least 1 characters long'),
    body('teacher').trim().exists().withMessage('Teacher is required'),
    checkValidations,
    groupsController.create
)

router.get('/',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.getAll
)

router.post('/students/:groupId', 
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.getStudents
)

router.get('/:id',
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.getById
)

router.get("/teacher/groups",
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.getForTeacher
)

router.delete('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.remove
)

router.post('/:groupId/students/:studentId',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.addStudent
)

router.post('/:groupId/studentPlate/:studentPlate',
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.addStudentByPlate
)

router.patch('/:groupId/teacher/:teacherId',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.changeTeacher
)

router.delete('/:groupId/students/:studentId',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.removeStudent
)

router.get('/all/groups',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.getGroups
)

module.exports = router;