const { body } = require('express-validator');

exports.registerValidation = [
    body('name').isString().isLength({ min: 2, max: 100 }).withMessage('Name must be a string between 2 and 100 characters'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').optional().isString().isLength({ min: 10, max: 10 }).withMessage('Phone must be exactly 10 digits'),
    body('password').isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['BUYER', 'SUPPLIER']).withMessage('Role must be BUYER or SUPPLIER'),
    body('company_name').isString().isLength({ min: 2, max: 200 }).withMessage('Company name is required and must be between 2 and 200 characters')
];

exports.loginValidation = [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
];

exports.updatePasswordValidation = [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isString().isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
];
