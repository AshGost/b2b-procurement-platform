const express = require('express');
const router = express.Router();
const dashboardController = require('./dashboard.controller.js');
const { authenticate } = require('../../middleware/auth.js');

router.get('/stats', authenticate, dashboardController.getStats);
router.get('/recent-activity', authenticate, dashboardController.getRecentActivity);

module.exports = router;
