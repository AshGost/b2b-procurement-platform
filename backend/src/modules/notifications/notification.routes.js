const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller.js');
const { authenticate } = require('../../middleware/auth.js');

router.get('/', authenticate, notificationController.getNotifications);
router.get('/unread-count', authenticate, notificationController.getUnreadCount);
router.patch('/:id/read', authenticate, notificationController.markAsRead);
router.patch('/read-all', authenticate, notificationController.markAllAsRead);

module.exports = router;
