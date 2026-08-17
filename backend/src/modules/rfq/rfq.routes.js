const express = require('express');
const router = express.Router();

const rfqController = require('./rfq.controller');
const { createRfqValidation, updateRfqValidation } = require('./rfq.validator');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');

// All routes require authentication
router.use(authenticate);

// Create RFQ
router.post(
  '/',
  authorize('BUYER'),
  validate(createRfqValidation),
  rfqController.createRfq
);

// Get all RFQs
router.get(
  '/',
  rfqController.getAllRfqs
);

// Get RFQ by ID
router.get(
  '/:id',
  rfqController.getRfqById
);

// Update RFQ
router.put(
  '/:id',
  authorize('BUYER'),
  validate(updateRfqValidation),
  rfqController.updateRfq
);

// Publish RFQ
router.patch(
  '/:id/publish',
  authorize('BUYER'),
  rfqController.publishRfq
);

// Delete RFQ
router.delete(
  '/:id',
  authorize('BUYER'),
  rfqController.deleteRfq
);

module.exports = router;
