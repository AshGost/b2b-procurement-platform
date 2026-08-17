const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

exports.getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.user_id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const unreadOnly = req.query.unread_only === 'true';

    const skip = (page - 1) * limit;

    const whereClause = { user_id: userId };
    if (unreadOnly) {
      whereClause.is_read = false;
    }

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where: whereClause,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit
      }),
      prisma.notification.count({ where: whereClause })
    ]);

    res.status(200).json({
      data: notifications,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user.user_id;

    const count = await prisma.notification.count({
      where: {
        user_id: userId,
        is_read: false
      }
    });

    res.status(200).json({ count });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const userId = req.user.user_id;
    const notificationId = req.params.id;

    const notification = await prisma.notification.findFirst({
      where: {
        notification_id: notificationId,
        user_id: userId
      }
    });

    if (!notification) {
      return next(new AppError('Notification not found', 404));
    }

    await prisma.notification.update({
      where: { notification_id: notificationId },
      data: { is_read: true }
    });

    res.status(200).json({ message: 'Notification marked as read' });
  } catch (error) {
    next(error);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user.user_id;

    await prisma.notification.updateMany({
      where: {
        user_id: userId,
        is_read: false
      },
      data: { is_read: true }
    });

    res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};
