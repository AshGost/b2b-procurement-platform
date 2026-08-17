const express = require('express');
const { sendMessage, getConversations, getMessages, markAsRead } = require('./message.controller.js');
const { authenticate } = require('../../middleware/auth.js');
const validate = require('../../middleware/validate.js');
const { sendMessageValidation } = require('./message.validator.js');

const router = express.Router();

router.post('/', authenticate, validate(sendMessageValidation), sendMessage);
router.get('/conversations', authenticate, getConversations);
router.get('/:userId', authenticate, getMessages);
router.patch('/:id/read', authenticate, markAsRead);

module.exports = router;
