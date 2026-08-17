const express = require('express');
const router = express.Router();
const supplierController = require('./supplier.controller');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');
const { updateSupplierValidation, addCapabilityValidation } = require('./supplier.validator');

router.use(authenticate);

router.get('/', supplierController.getAllSuppliers);
router.get('/:id', supplierController.getSupplierById);

router.put('/profile', authorize('SUPPLIER'), updateSupplierValidation, validate, supplierController.updateSupplierProfile);

router.post('/capabilities', authorize('SUPPLIER'), addCapabilityValidation, validate, supplierController.addCapability);
router.delete('/capabilities/:id', authorize('SUPPLIER'), supplierController.removeCapability);

module.exports = router;
