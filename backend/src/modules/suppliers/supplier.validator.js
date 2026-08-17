const { body } = require('express-validator');

const updateSupplierValidation = [
    body('company_name').optional().isString().isLength({ min: 2, max: 200 }).withMessage('Company name must be between 2 and 200 characters'),
    body('phone').optional().isString().isLength({ min: 10 }).withMessage('Phone must be at least 10 characters'),
    body('gst_number').optional().isString(),
    body('address').optional().isString(),
    body('city').optional().isString(),
    body('state').optional().isString(),
    body('pincode').optional().isString().matches(/^\d{6}$/).withMessage('Pincode must be exactly 6 digits')
];

const addCapabilityValidation = [
    body('category_id').isInt().withMessage('Category ID is required and must be an integer'),
    body('machines').optional().isString(),
    body('certifications').optional().isString(),
    body('minimum_order_qty').optional().isInt({ min: 1 }).withMessage('Minimum order quantity must be at least 1'),
    body('lead_time_days').optional().isInt({ min: 1 }).withMessage('Lead time days must be at least 1'),
    body('description').optional().isString()
];

module.exports = {
    updateSupplierValidation,
    addCapabilityValidation
};
