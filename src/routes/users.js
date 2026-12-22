const { Router } = require('express');
const { body } = require('express-validator');
const { usersController } = require('../controllers');
const { checkValidations, checkUserToken, checkHasAdminPrivileges, checkHasTeacherPrivileges } = require('../middlewares')


const router = Router();
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");


router.post('/create',
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 3 characters long'),
    body('lastName').trim().isLength({ min: 2 }).withMessage('Last name must be at least 3 characters long'),
    body('email').trim().isEmail().withMessage('Email is not a valid email'),
    body('password').trim().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    checkValidations,
    usersController.create
)

router.use(checkUserToken, requireInstitutionAccess);

router.post('/students',
    checkUserToken,
    checkHasTeacherPrivileges,
    usersController.getAllStudents
)

router.post('/members',
    checkHasAdminPrivileges,
    body('name').trim().isLength({ min: 2 }),
    body('lastName').trim().isLength({ min: 2 }),
    body('email').trim().isEmail(),
    body('password').isLength({ min: 8 }),
    body('role').isIn(['student', 'teacher', 'admin']),
    body('careerId').optional({ nullable: true }).isInt({ min: 1 }),
    checkValidations,
    usersController.createInstitutionMember
)

router.post('/memberships',
    checkHasAdminPrivileges,
    body('userId').isInt({ min: 1 }),
    body('role').isIn(['student', 'teacher', 'admin']),
    body('careerId').optional({ nullable: true }).isInt({ min: 1 }),
    checkValidations,
    usersController.addInstitutionMembership
)

router.post('/teachers',
    checkUserToken,
    checkHasAdminPrivileges,
    usersController.getAllTeachers
)

router.post('/admins', 
    checkUserToken,
    checkHasAdminPrivileges,
    usersController.getAllAdmins
)


// Obtener usuario por id
router.get('/:id',  
    checkUserToken,
    checkHasTeacherPrivileges,  
    usersController.getById
)

router.get('/role/:role',
    checkUserToken,
    checkHasTeacherPrivileges,
    usersController.getAllByRole
)

router.get('/plate/:plate',
    checkUserToken,
    checkHasTeacherPrivileges,
    usersController.getByPlate
)

router.delete('/:id',
    checkUserToken,
    checkHasAdminPrivileges,
    usersController.disableUser
)

router.patch('/:id',
    checkHasAdminPrivileges,
    body('name').optional().trim().notEmpty().isLength({ min: 2 }).withMessage('Name must be at least 3 characters long'),
    body('lastName').optional().trim().notEmpty().isLength({ min: 2 }).withMessage('Last name must be at least 3 characters long'),
    body('email').optional().trim().notEmpty().isEmail().withMessage('Email is not a valid email'),
    body('enLevel').optional().trim().notEmpty().isIn(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).withMessage('English level must be one of the following: A1, A2, B1, B2, C1, C2'),
    body('frLevel').optional().trim().notEmpty().isIn(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).withMessage('French level must be one of the following: A1, A2, B1, B2, C1, C2'),
    body('careerId').optional({ nullable: true }).isInt({ min: 1 }),
    body('role').optional().isIn(['student', 'teacher', 'admin']),
    checkValidations,
    usersController.updateUser
)

module.exports = router;