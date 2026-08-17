const { body, validationResult } = require('express-validator');

exports.createCategoryValidation = [
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .notEmpty()
    .withMessage('Name is required'),
  body('parent_category_id')
    .optional({ nullable: true, checkFalsy: true })
    .isInt()
    .withMessage('Parent category ID must be an integer')
    .toInt(),
  body('description')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage('Description must be a string')
    .trim()
];

exports.updateCategoryValidation = [
  body('name')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('description')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .withMessage('Description must be a string')
    .trim(),
  body('status')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(['ACTIVE', 'INACTIVE'])
    .withMessage('Status must be either ACTIVE or INACTIVE')
];

exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};
