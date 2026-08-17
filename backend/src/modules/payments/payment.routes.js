const express = require('express');
const router = express.Router();
const paymentController = require('./payment.controller.js');
const { createPaymentValidation, updatePaymentStatusValidation } = require('./payment.validator.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const { validationResult } = require('express-validator');
const { AppError } = require('../../middleware/errorHandler.js');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError(errors.array()[0].msg, 400));
  }
  next();
};

router.post('/', authenticate, authorize('BUYER'), createPaymentValidation, validate, paymentController.createPayment);
router.get('/order/:orderId', authenticate, paymentController.getPaymentsForOrder);
router.get('/:id', authenticate, paymentController.getPaymentById);
router.patch('/:id/status', authenticate, authorize('ADMIN'), updatePaymentStatusValidation, validate, paymentController.updatePaymentStatus);

module.exports = router;
