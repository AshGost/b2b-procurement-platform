const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

exports.getStats = async (req, res, next) => {
  try {
    const userId = req.user.user_id;
    const role = req.user.role;

    if (role === 'BUYER') {
      const [total_rfqs, active_orders, pending_quotes, paymentsSum] = await Promise.all([
        prisma.rfqRequirement.count({ where: { user_id: userId } }),
        prisma.order.count({
          where: {
            user_id: userId,
            status: { notIn: ['DELIVERED', 'CANCELLED'] }
          }
        }),
        prisma.quote.count({
          where: {
            rfq: { user_id: userId },
            status: 'PENDING'
          }
        }),
        prisma.payment.aggregate({
          _sum: { amount: true },
          where: {
            order: { user_id: userId },
            status: 'COMPLETED'
          }
        })
      ]);

      return res.status(200).json({
        total_rfqs,
        active_orders,
        pending_quotes,
        total_spent: paymentsSum._sum.amount || 0
      });
    } else if (role === 'SUPPLIER') {
      const supplier = await prisma.supplier.findUnique({ where: { user_id: userId } });
      if (!supplier) {
        return next(new AppError('Supplier profile not found', 404));
      }

      const [total_quotes_sent, active_orders, pending_rfqs, paymentsSum] = await Promise.all([
        prisma.quote.count({ where: { supplier_id: supplier.supplier_id } }),
        prisma.order.count({
          where: {
            supplier_id: supplier.supplier_id,
            status: { notIn: ['DELIVERED', 'CANCELLED'] }
          }
        }),
        // Assuming there's some linkage between supplier categories and RFQ categories
        // Simplified for this example to just count published RFQs
        prisma.rfqRequirement.count({ where: { status: 'PUBLISHED' } }),
        prisma.payment.aggregate({
          _sum: { amount: true },
          where: {
            order: { supplier_id: supplier.supplier_id },
            status: 'COMPLETED'
          }
        })
      ]);

      return res.status(200).json({
        total_quotes_sent,
        active_orders,
        pending_rfqs,
        total_earned: paymentsSum._sum.amount || 0
      });
    } else {
      return res.status(200).json({ message: 'Dashboard stats not available for this role' });
    }
  } catch (error) {
    next(error);
  }
};

exports.getRecentActivity = async (req, res, next) => {
  try {
    const userId = req.user.user_id;
    const role = req.user.role;

    if (role === 'BUYER') {
      const [recentRfqs, recentOrders, recentQuotes] = await Promise.all([
        prisma.rfqRequirement.findMany({
          where: { user_id: userId },
          orderBy: { created_at: 'desc' },
          take: 5,
          select: { rfq_id: true, title: true, status: true, created_at: true }
        }),
        prisma.order.findMany({
          where: { user_id: userId },
          orderBy: { created_at: 'desc' },
          take: 5,
          select: { order_id: true, order_number: true, status: true, created_at: true, total_amount: true }
        }),
        prisma.quote.findMany({
          where: { rfq: { user_id: userId } },
          orderBy: { created_at: 'desc' },
          take: 5,
          select: { quote_id: true, status: true, created_at: true, total_amount: true }
        })
      ]);

      return res.status(200).json({
        recent_rfqs: recentRfqs,
        recent_orders: recentOrders,
        recent_quotes: recentQuotes
      });
    } else if (role === 'SUPPLIER') {
      const supplier = await prisma.supplier.findUnique({ where: { user_id: userId } });
      if (!supplier) {
        return next(new AppError('Supplier profile not found', 404));
      }

      const [recentQuotes, recentOrders] = await Promise.all([
        prisma.quote.findMany({
          where: { supplier_id: supplier.supplier_id },
          orderBy: { created_at: 'desc' },
          take: 5,
          select: { quote_id: true, status: true, created_at: true, total_amount: true }
        }),
        prisma.order.findMany({
          where: { supplier_id: supplier.supplier_id },
          orderBy: { created_at: 'desc' },
          take: 5,
          select: { order_id: true, order_number: true, status: true, created_at: true, total_amount: true }
        })
      ]);

      return res.status(200).json({
        recent_quotes: recentQuotes,
        recent_orders: recentOrders
      });
    } else {
      return res.status(200).json({ message: 'Recent activity not available for this role' });
    }
  } catch (error) {
    next(error);
  }
};
