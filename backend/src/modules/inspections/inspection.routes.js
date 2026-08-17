const express = require('express');
const { createInspection, getInspectionForOrder } = require('./inspection.controller.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');
const { createInspectionValidation } = require('./inspection.validator.js');

const router = express.Router();

router.post('/', authenticate, authorize('BUYER'), validate(createInspectionValidation), createInspection);
router.get('/order/:orderId', authenticate, getInspectionForOrder);

module.exports = router;
