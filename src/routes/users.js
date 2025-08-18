const { Router } = require('express')
const { body } = require('express-validator')
const { usersController } = require('../controllers')
const { checkValidations, checkUserToken, checkHasAdminPrivileges, checkHasTeacherPrivileges } = require('../middlewares')

const router = Router()

router.post('/create',
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 3 characters long'),
    body('lastName').trim().isLength({ min: 2 }).withMessage('Last name must be at least 3 characters long'),
    body('email').trim().isEmail().withMessage('Email is not a valid email'),
    body('password').trim().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    checkValidations,
    usersController.create
)

router.get('/students', 
    usersController.getAllStudents
)

router.get('/teachers',
    checkUserToken,
    checkHasAdminPrivileges,
    usersController.getAllTeachers
)

router.get('/admins', 
    usersController.getAllAdmins
)

router.get('/:id',
    usersController.getById
)

router.get('/plate/:plate',
    checkUserToken,
    checkHasTeacherPrivileges,    
    usersController.getByPlate
)

router.delete('/:id',
    usersController.disableUser
)

router.put('/:id',
    body('name').optional().trim().notEmpty().isLength({ min: 2 }).withMessage('Name must be at least 3 characters long'),
    body('lastName').optional().trim().notEmpty().isLength({ min: 2 }).withMessage('Last name must be at least 3 characters long'),
    body('email').optional().trim().notEmpty().isEmail().withMessage('Email is not a valid email'),
    body('password').optional().trim().notEmpty().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('role').optional().trim().notEmpty().isIn(['admin', 'student', 'teacher']).withMessage('Role must be one of the following: admin, student, teacher'),
    body('enLevel').optional().trim().notEmpty().isIn(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).withMessage('English level must be one of the following: A1, A2, B1, B2, C1, C2'),
    body('frLevel').optional().trim().notEmpty().isIn(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).withMessage('French level must be one of the following: A1, A2, B1, B2, C1, C2'),
    checkValidations,
    usersController.updateUser
)

module.exports = router;