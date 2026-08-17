const express = require('express');
const router = express.Router();
const orderController = require('./order.controller.js');
const { createOrderValidation, updateStatusValidation } = require('./order.validator.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');

// All routes require authentication
router.use(authenticate);

// Create order
router.post(
  '/',
  authorize('BUYER'),
  validate(createOrderValidation),
  orderController.createOrder
);

// Get my orders
router.get(
  '/',
  orderController.getMyOrders
);

// Get order by ID
router.get(
  '/:id',
  orderController.getOrderById
);

// Update order status
router.patch(
  '/:id/status',
  validate(updateStatusValidation),
  orderController.updateOrderStatus
);

// Cancel order
router.patch(
  '/:id/cancel',
  orderController.cancelOrder
);

module.exports = router;
