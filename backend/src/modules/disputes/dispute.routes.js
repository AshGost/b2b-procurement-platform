const express = require('express');
const {
  raiseDispute,
  getDisputeById,
  getDisputeForOrder,
  resolveDispute,
  rejectDispute,
  getSettlementForOrder
} = require('./dispute.controller.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');
const { raiseDisputeValidation } = require('./dispute.validator.js');

const router = express.Router();

// Dispute endpoints
router.post('/', authenticate, authorize('BUYER'), validate(raiseDisputeValidation), raiseDispute);
router.get('/:id', authenticate, getDisputeById);
router.get('/order/:orderId', authenticate, getDisputeForOrder);
router.patch('/:id/resolve', authenticate, resolveDispute);
router.patch('/:id/reject', authenticate, authorize('SUPPLIER'), rejectDispute);

// Settlement endpoint
router.get('/settlement/order/:orderId', authenticate, getSettlementForOrder);

module.exports = router;
