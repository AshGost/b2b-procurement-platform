const { body } = require('express-validator');

const createInspectionValidation = [
  body('order_id').isInt().withMessage('order_id must be an integer'),
  body('inspector_notes').optional().isString(),
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.order_item_id').isInt().withMessage('order_item_id must be an integer'),
  body('items.*.ordered_qty').isFloat({ min: 0 }).withMessage('ordered_qty must be a positive number'),
  body('items.*.received_qty').isFloat({ min: 0 }).withMessage('received_qty must be a positive number'),
  body('items.*.defective_qty').optional().isFloat({ min: 0 }).withMessage('defective_qty must be a positive number'),
  body('items.*.defect_type').optional().isIn(['UNIT', 'WEIGHT', 'LENGTH']).withMessage('Invalid defect type'),
  body('items.*.defect_description').optional().isString(),
  body('items.*.is_defective').optional().isBoolean(),
];

module.exports = { createInspectionValidation };
