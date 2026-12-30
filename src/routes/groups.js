const { Router } = require("express");
const { checkUserToken, checkHasAdminPrivileges, checkValidations, checkHasTeacherPrivileges } = require('../middlewares');
const { body } = require('express-validator');
const { groupsController } = require("../controllers");

const router = Router();
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");

router.use(checkUserToken, requireInstitutionAccess);


/**
 * Crear grupo
 */
router.post("/create", 
    checkUserToken,
    checkHasAdminPrivileges,
    body('name').trim().isLength({ min: 2 }).withMessage('Group name must be at least 2 characters long'),
    body('career').trim().isLength({ min: 1 }).withMessage('Career must be at least 1 characters long'),
    body('teacher').trim().exists().withMessage('Teacher is required'),
    checkValidations,
    groupsController.create
)

/**
 * Obtener todos los grupos
 */
router.get('/',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.getAll
)

/**
 * Obtener todos los estudiantes de un grupo por id
 */
router.post('/students/:groupId', 
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.getStudents
)

/**
 * Obtener un grupo por id
 */
router.get('/:id',
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.getById
)

/**
 * Obtener grupos del maestro
 */
router.get("/teacher/groups",
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.getForTeacher
)

/**
 * Eliminar grupo
 */
router.delete('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.remove
)

/**
 * Añadir estudiante por id
 */
router.post('/:groupId/students/:studentId',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.addStudent
)

/**
 * Añadir estudiante por matricula
 */
router.post('/:groupId/studentPlate/:studentPlate',
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.addStudentByPlate
)

/**
 * Cambiar maestro de un grupo
 */
router.put('/:groupId/teacher/:teacherId',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.changeTeacher
)


/**
 * Eliminar estudiante en grupo
 */
router.delete('/:groupId/students/:studentId',
    checkUserToken,
    checkHasTeacherPrivileges,
    groupsController.removeStudent
)


/**
 * Obtener todos los grupos
 */
router.get('/all/groups',
    checkUserToken,
    checkHasAdminPrivileges,
    groupsController.getGroups
)

module.exports = router;