const express = require('express');
const { validationResult } = require('express-validator');
const authController = require('./auth.controller.js');
const { registerValidation, loginValidation, updatePasswordValidation } = require('./auth.validator.js');
const { authenticate } = require('../../middleware/auth.js');

const router = express.Router();

// Helper middleware to run express-validator chains and check for errors
const validate = (validations) => {
    return async (req, res, next) => {
        for (let validation of validations) {
            const result = await validation.run(req);
            if (result.errors.length) break;
        }

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        res.status(400).json({ errors: errors.array() });
    };
};

router.post('/register', validate(registerValidation), authController.register);
router.post('/login', validate(loginValidation), authController.login);
router.get('/me', authenticate, authController.getMe);
router.put('/update-password', authenticate, validate(updatePasswordValidation), authController.updatePassword);

module.exports = router;
