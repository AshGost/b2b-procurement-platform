const { body } = require('express-validator');

exports.createPaymentValidation = [
  body('order_id').isInt().withMessage('Order ID must be an integer'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('payment_method').isIn(['UPI', 'BANK_TRANSFER', 'CREDIT_CARD', 'ESCROW']).withMessage('Invalid payment method')
];

exports.updatePaymentStatusValidation = [
  body('status').isIn(['COMPLETED', 'FAILED', 'REFUNDED']).withMessage('Invalid status')
];
