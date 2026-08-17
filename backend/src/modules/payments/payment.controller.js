const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

exports.createPayment = async (req, res, next) => {
  try {
    const { order_id, amount, payment_method } = req.body;
    const buyer_id = req.user.user_id;

    // Verify buyer owns the order
    const order = await prisma.order.findUnique({ where: { order_id } });
    if (!order) return next(new AppError('Order not found', 404));
    if (order.user_id !== buyer_id) return next(new AppError('Unauthorized: You do not own this order', 403));

    const transaction_id = `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payment = await prisma.payment.create({
      data: {
        order_id,
        amount,
        payment_method,
        transaction_id,
        payment_date: new Date(),
        status: 'COMPLETED' // Mock payment always succeeds
      }
    });

    res.status(201).json({ status: 'success', data: payment });
  } catch (error) {
    next(error);
  }
};

exports.getPaymentsForOrder = async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const userId = req.user.user_id;

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { supplier: true }
    });

    if (!order) return next(new AppError('Order not found', 404));

    // Only buyer or supplier of the order can view
    const isBuyer = order.user_id === userId;
    const isSupplier = order.supplier && order.supplier.user_id === userId;

    if (!isBuyer && !isSupplier) {
      return next(new AppError('Unauthorized to view these payments', 403));
    }

    const payments = await prisma.payment.findMany({ where: { order_id: orderId } });
    res.status(200).json({ status: 'success', data: payments });
  } catch (error) {
    next(error);
  }
};

exports.getPaymentById = async (req, res, next) => {
  try {
    const paymentId = parseInt(req.params.id);
    const userId = req.user.user_id;

    const payment = await prisma.payment.findUnique({
      where: { payment_id: paymentId },
      include: { order: { include: { supplier: true } } }
    });

    if (!payment) return next(new AppError('Payment not found', 404));

    // Check permissions
    const isBuyer = payment.order.user_id === userId;
    const isSupplier = payment.order.supplier && payment.order.supplier.user_id === userId;
    
    if (!isBuyer && !isSupplier) {
      return next(new AppError('Unauthorized to view this payment', 403));
    }

    res.status(200).json({ status: 'success', data: payment });
  } catch (error) {
    next(error);
  }
};

exports.updatePaymentStatus = async (req, res, next) => {
  try {
    const paymentId = parseInt(req.params.id);
    const { status } = req.body;

    const payment = await prisma.payment.update({
      where: { payment_id: paymentId },
      data: { status }
    });

    res.status(200).json({ status: 'success', data: payment });
  } catch (error) {
    next(error);
  }
};
