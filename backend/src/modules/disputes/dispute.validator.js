const { body } = require('express-validator');

const raiseDisputeValidation = [
  body('order_id').isInt().withMessage('order_id must be an integer'),
  body('inspection_id').isInt().withMessage('inspection_id must be an integer'),
  body('sector').isIn(['CONSTRUCTION', 'TEXTILES', 'FURNITURE', 'METALS']).withMessage('sector must be CONSTRUCTION, TEXTILES, FURNITURE, or METALS'),
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.order_item_id').isInt().withMessage('order_item_id must be an integer'),
  body('items.*.defect_type').isIn(['UNIT', 'WEIGHT', 'LENGTH']).withMessage('Invalid defect type'),
  body('items.*.received_qty').isFloat({ min: 0 }).withMessage('received_qty must be positive'),
  body('items.*.defective_qty').isFloat({ min: 0 }).withMessage('defective_qty must be positive'),
];

module.exports = { raiseDisputeValidation };
