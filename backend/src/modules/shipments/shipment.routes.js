const express = require('express');
const router = express.Router();
const shipmentController = require('./shipment.controller.js');
const { createShipmentValidation, updateShipmentValidation } = require('./shipment.validator.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const { validationResult } = require('express-validator');
const { AppError } = require('../../middleware/errorHandler.js');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError(errors.array()[0].msg, 400));
  }
  next();
};

router.post('/', authenticate, authorize('SUPPLIER'), createShipmentValidation, validate, shipmentController.createShipment);
router.get('/order/:orderId', authenticate, shipmentController.getShipmentForOrder);
router.patch('/:id', authenticate, authorize('SUPPLIER'), updateShipmentValidation, validate, shipmentController.updateShipment);

module.exports = router;
