const express = require('express');
const { createReview, getReviewsForSupplier, getReviewForOrder } = require('./review.controller.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');
const { createReviewValidation } = require('./review.validator.js');

const router = express.Router();

router.post('/', authenticate, authorize('BUYER'), validate(createReviewValidation), createReview);
router.get('/supplier/:supplierId', getReviewsForSupplier);
router.get('/order/:orderId', authenticate, getReviewForOrder);

module.exports = router;
