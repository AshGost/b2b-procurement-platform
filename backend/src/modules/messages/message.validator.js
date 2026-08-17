const { body } = require('express-validator');

const sendMessageValidation = [
  body('receiver_id').isInt().withMessage('receiver_id must be an integer'),
  body('message').trim().notEmpty().withMessage('message is required').isLength({ max: 2000 }).withMessage('message max 2000 chars'),
  body('related_entity_type').optional().isIn(['RFQ', 'ORDER', 'QUOTE']).withMessage('Invalid entity type'),
  body('related_entity_id').optional().isInt().withMessage('related_entity_id must be an integer'),
];

module.exports = {
  sendMessageValidation,
};
