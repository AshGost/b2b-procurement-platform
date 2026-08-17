const { body } = require('express-validator');

const createQuoteValidation = [
    body('rfq_id').isInt().withMessage('RFQ ID must be an integer'),
    body('total_amount').isFloat({ gt: 0 }).withMessage('Total amount must be greater than 0'),
    body('valid_until').isISO8601().toDate().withMessage('Valid until must be a valid ISO date')
        .custom((value) => {
            if (new Date(value) <= new Date()) {
                throw new Error('Valid until date must be in the future');
            }
            return true;
        }),
    body('payment_terms').isString().notEmpty().withMessage('Payment terms are required'),
    body('delivery_time_days').isInt({ min: 1 }).withMessage('Delivery time days must be at least 1'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('items.*.rfq_item_id').isInt().withMessage('RFQ item ID must be an integer'),
    body('items.*.unit_price').isFloat({ gt: 0 }).withMessage('Unit price must be greater than 0'),
    body('items.*.total_price').isFloat({ gt: 0 }).withMessage('Total price must be greater than 0')
];

module.exports = {
    createQuoteValidation
};
