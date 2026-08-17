const { body } = require('express-validator');

const createReviewValidation = [
  body('order_id').isInt().withMessage('order_id must be an integer'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('rating must be between 1 and 5'),
  body('review_text').optional().isString().isLength({ max: 1000 }).withMessage('review_text max 1000 chars'),
];

module.exports = {
  createReviewValidation,
};
