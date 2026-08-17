const { body } = require('express-validator');

exports.createOrderValidation = [
  body('quote_id')
    .notEmpty()
    .withMessage('Quote ID is required')
    .isInt()
    .withMessage('Quote ID must be an integer'),
  body('payment_terms')
    .optional()
    .isString()
    .withMessage('Payment terms must be a string')
];

exports.updateStatusValidation = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isString()
    .withMessage('Status must be a string')
    .isIn(['CONFIRMED', 'IN_PRODUCTION', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
    .withMessage('Invalid status')
];
