const express = require('express');
const router = express.Router();
const categoryController = require('./category.controller.js');
const { authenticate, authorize } = require('../../middleware/auth.js');
const { createCategoryValidation, updateCategoryValidation, validate } = require('./category.validator.js');

// Public routes
router.get('/', categoryController.getAllCategories);
router.get('/:id', categoryController.getCategoryById);

// Protected routes - Admin only
router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  createCategoryValidation,
  validate,
  categoryController.createCategory
);

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  updateCategoryValidation,
  validate,
  categoryController.updateCategory
);

module.exports = router;
