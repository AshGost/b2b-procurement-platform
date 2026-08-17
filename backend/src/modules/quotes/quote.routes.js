const express = require('express');
const router = express.Router();
const quoteController = require('./quote.controller');
const { authenticate, authorize } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');
const { createQuoteValidation } = require('./quote.validator');

router.use(authenticate);

router.post('/', authorize('SUPPLIER'), createQuoteValidation, validate, quoteController.createQuote);
router.get('/rfq/:rfqId', authorize('BUYER'), quoteController.getQuotesForRfq);
router.get('/my', authorize('SUPPLIER'), quoteController.getMyQuotes);
router.patch('/:id/accept', authorize('BUYER'), quoteController.acceptQuote);
router.patch('/:id/reject', authorize('BUYER'), quoteController.rejectQuote);

module.exports = router;
