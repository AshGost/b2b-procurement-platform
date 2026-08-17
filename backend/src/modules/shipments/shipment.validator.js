const { body } = require('express-validator');

exports.createShipmentValidation = [
  body('order_id').isInt().withMessage('Order ID must be an integer'),
  body('tracking_number').optional().isString().withMessage('Tracking number must be a string'),
  body('courier_name').optional().isString().withMessage('Courier name must be a string'),
  body('expected_delivery_date').optional().isISO8601().withMessage('Invalid date format')
];

exports.updateShipmentValidation = [
  body('tracking_number').optional().isString().withMessage('Tracking number must be a string'),
  body('courier_name').optional().isString().withMessage('Courier name must be a string'),
  body('shipped_date').optional().isISO8601().withMessage('Invalid date format'),
  body('expected_delivery_date').optional().isISO8601().withMessage('Invalid date format'),
  body('delivered_date').optional().isISO8601().withMessage('Invalid date format'),
  body('status').optional().isIn(['PREPARING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'RETURNED']).withMessage('Invalid status')
];
