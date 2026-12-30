const { Router } = require('express');
const { body } = require('express-validator');
const { usersController, invitationsController } = require('../controllers');
const {
    checkValidations,
    checkUserToken,
    checkHasAdminPrivileges,
    checkHasTeacherPrivileges
} = require('../middlewares');
const checkHasSuperAdminPrivileges = require("../middlewares/checkHasSuperAdminPrivileges");
const requireInstitutionAccess = require("../middlewares/requireInstitutionAccess");

const router = Router();

router.get('/invitations/:token', invitationsController.getInvitation);

router.post('/invitations/:token/accept',
    body('password').isLength({ min: 8 }),
    body('passwordConfirmation').isLength({ min: 8 }),
    checkValidations,
    invitationsController.acceptInvitation
);

router.post('/invitations',
    checkUserToken,
    requireInstitutionAccess,
    checkHasTeacherPrivileges,
    body('name').trim().isLength({ min: 2 }),
    body('lastName').trim().isLength({ min: 2 }),
    body('email').trim().isEmail(),
    body('plate').optional({ nullable: true }).trim(),
    body('role').isIn(['student', 'teacher', 'admin']),
    body('careerId').optional({ nullable: true }).isInt({ min: 1 }),
    body('plate').custom((value, { req }) => {
        if (req.body.role === 'student' && !value?.trim()) {
            throw new Error('Student ID is required for students');
        }
        return true;
    }),
    body('careerId').custom((value, { req }) => {
        if (req.body.role === 'student' && !value) {
            throw new Error('Career is required for students');
        }
        return true;
    }),
    checkValidations,
    invitationsController.createInstitutionInvitation
);

router.post('/global-invitations',
    checkUserToken,
    checkHasSuperAdminPrivileges,
    body('name').trim().isLength({ min: 2 }),
    body('lastName').trim().isLength({ min: 2 }),
    body('email').trim().isEmail(),
    checkValidations,
    invitationsController.createGlobalAdminInvitation
);

router.use(checkUserToken, requireInstitutionAccess);

router.post('/students',
    checkHasTeacherPrivileges,
    usersController.getAllStudents
);

router.post('/memberships',
    checkHasAdminPrivileges,
    body('userId').isInt({ min: 1 }),
    body('role').isIn(['student', 'teacher', 'admin']),
    body('careerId').optional({ nullable: true }).isInt({ min: 1 }),
    checkValidations,
    usersController.addInstitutionMembership
);

router.post('/teachers',
    checkHasAdminPrivileges,
    usersController.getAllTeachers
);

router.post('/admins',
    checkHasAdminPrivileges,
    usersController.getAllAdmins
);

router.get('/:id',
    checkHasTeacherPrivileges,
    usersController.getById
);

router.get('/role/:role',
    checkHasTeacherPrivileges,
    usersController.getAllByRole
);

router.get('/plate/:plate',
    checkHasTeacherPrivileges,
    usersController.getByPlate
);

router.delete('/:id',
    checkHasAdminPrivileges,
    usersController.disableUser
);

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
);

module.exports = router;
