const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

const sendMessage = async (req, res, next) => {
  try {
    const { receiver_id, message, related_entity_type, related_entity_id } = req.body;
    const sender_id = req.user.user_id;

    if (sender_id === receiver_id) {
      return next(new AppError('Cannot send message to yourself', 400));
    }

    const newMessage = await prisma.message.create({
      data: {
        sender_id,
        receiver_id,
        message,
        related_entity_type,
        related_entity_id,
      },
    });

    res.status(201).json({ success: true, data: newMessage });
  } catch (error) {
    next(error);
  }
};

const getConversations = async (req, res, next) => {
  try {
    const userId = req.user.user_id;

    // Fetch all messages where user is sender or receiver
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { sender_id: userId },
          { receiver_id: userId },
        ],
      },
      orderBy: {
        sent_at: 'desc',
      },
      include: {
        sender: { select: { user_id: true, name: true } },
        receiver: { select: { user_id: true, name: true } },
      }
    });

    const conversationsMap = new Map();

    messages.forEach((msg) => {
      const isSender = msg.sender_id === userId;
      const otherUser = isSender ? msg.receiver : msg.sender;
      const otherUserId = otherUser.user_id;

      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          other_user_id: otherUserId,
          other_user_name: otherUser.name,
          last_message_text: msg.message,
          last_message_time: msg.sent_at,
          unread_count: 0,
        });
      }

      const conv = conversationsMap.get(otherUserId);
      if (!isSender && msg.read_at === null) {
        conv.unread_count += 1;
      }
    });

    const conversations = Array.from(conversationsMap.values());

    res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
};

const getMessages = async (req, res, next) => {
  try {
    const otherUserId = parseInt(req.params.userId, 10);
    const userId = req.user.user_id;

    // Get messages between current user and other user
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { sender_id: userId, receiver_id: otherUserId },
          { sender_id: otherUserId, receiver_id: userId },
        ],
      },
      orderBy: {
        sent_at: 'asc',
      },
    });

    // Mark received messages as read
    const unreadMessageIds = messages
      .filter(msg => msg.receiver_id === userId && msg.read_at === null)
      .map(msg => msg.message_id);

    if (unreadMessageIds.length > 0) {
      await prisma.message.updateMany({
        where: { message_id: { in: unreadMessageIds } },
        data: { read_at: new Date() },
      });
    }

    res.status(200).json({ success: true, data: messages });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const messageId = parseInt(req.params.id, 10);
    const userId = req.user.user_id;

    const message = await prisma.message.findUnique({
      where: { message_id: messageId },
    });

    if (!message) {
      return next(new AppError('Message not found', 404));
    }

    if (message.receiver_id !== userId) {
      return next(new AppError('Not authorized to mark this message as read', 403));
    }

    const updatedMessage = await prisma.message.update({
      where: { message_id: messageId },
      data: { read_at: new Date() },
    });

    res.status(200).json({ success: true, data: updatedMessage });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getConversations,
  getMessages,
  markAsRead,
};
