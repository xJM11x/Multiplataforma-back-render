const { Router } = require('express');
const { body } = require('express-validator');


const router = Router();

router.post('/create', 
    body('name').trim().isLenght({ min: 2 }).withMessage('Name must be at least 3 characters long'),
    body('lastName').trim().isLength({ min: 2 }).withMessage('Last name must be at least 3 characters long'),
    body('email').trim().isEmail().withMessage('Email is not a valid email'),
    body('password').trim().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    usersController.create
)

module.exports = router;