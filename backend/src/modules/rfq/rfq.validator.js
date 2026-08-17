const { body } = require('express-validator');

exports.createRfqValidation = [
  body('title')
    .isString()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .isString()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('category_id')
    .isInt()
    .withMessage('Category ID must be a valid integer'),
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  body('unit')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Unit is required'),
  body('quality_spec')
    .optional()
    .isString()
    .trim(),
  body('delivery_location')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Delivery location is required'),
  body('required_delivery_date')
    .isISO8601()
    .toDate()
    .custom((value) => {
      if (value <= new Date()) {
        throw new Error('Required delivery date must be in the future');
      }
      return true;
    }),
  body('items')
    .isArray({ min: 1 })
    .withMessage('At least one item is required'),
  body('items.*.product_name')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Product name is required for all items'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1 for all items')
];

exports.updateRfqValidation = [
  body('title')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('category_id')
    .optional()
    .isInt()
    .withMessage('Category ID must be a valid integer'),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
  body('unit')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Unit is required'),
  body('quality_spec')
    .optional()
    .isString()
    .trim(),
  body('delivery_location')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Delivery location is required'),
  body('required_delivery_date')
    .optional()
    .isISO8601()
    .toDate()
    .custom((value) => {
      if (value <= new Date()) {
        throw new Error('Required delivery date must be in the future');
      }
      return true;
    }),
  body('items')
    .optional()
    .isArray()
    .withMessage('Items must be an array'),
  body('items.*.product_name')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Product name is required'),
  body('items.*.quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1')
];
