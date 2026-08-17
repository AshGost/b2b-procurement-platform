const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

exports.createOrder = async (req, res, next) => {
  try {
    const { quote_id, payment_terms } = req.body;
    const userId = req.user.id;

    // FIX: PK is quote_id, include rfq_item for product_name
    const quote = await prisma.quote.findUnique({
      where: { quote_id: parseInt(quote_id) },
      include: {
        rfq: true,
        items: {
          include: {
            rfq_item: {
              select: { product_name: true }
            }
          }
        }
      }
    });

    if (!quote) {
      return next(new AppError('Quote not found', 404));
    }

    // FIX: rfq.user_id is the buyer (not buyer_id)
    if (quote.rfq.user_id !== userId) {
      return next(new AppError('Not authorized to create order for this quote', 403));
    }

    if (quote.status !== 'ACCEPTED') {
      return next(new AppError('Quote must be accepted before creating an order', 400));
    }

    const timestamp = Date.now();
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const order_number = `ORD-${timestamp}-${randomDigits}`;

    // FIX: Use user_id (not buyer_id), get product_name from rfq_item
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          order_number,
          user_id: userId, // FIX: field is user_id, not buyer_id
          supplier_id: quote.supplier_id,
          quote_id: quote.quote_id,
          total_amount: quote.total_amount,
          payment_terms: payment_terms || quote.payment_terms,
          status: 'PLACED',
          items: {
            create: quote.items.map(item => ({
              product_name: item.rfq_item.product_name, // FIX: get from rfq_item relation
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price
            }))
          }
        },
        include: {
          items: true
        }
      });

      return newOrder;
    });

    res.status(201).json({
      status: 'success',
      data: { order }
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const { page = 1, limit = 10, status } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};

    if (role === 'BUYER') {
      // FIX: Order field is user_id for buyer
      where.user_id = userId;
    } else if (role === 'SUPPLIER') {
      // FIX: Need to find supplier record first, then use supplier_id PK
      const supplier = await prisma.supplier.findUnique({
        where: { user_id: userId }
      });
      if (!supplier) {
        return next(new AppError('Supplier profile not found', 404));
      }
      where.supplier_id = supplier.supplier_id;
    }

    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip: skip,
        take: parseInt(limit),
        orderBy: { created_at: 'desc' },
        include: {
          supplier: {
            select: { company_name: true, city: true }
          },
          buyer: {
            select: { name: true, email: true }
          },
          _count: {
            select: { items: true }
          }
        }
      }),
      prisma.order.count({ where })
    ]);

    const formattedOrders = orders.map(order => {
      const { _count, ...orderData } = order;
      return {
        ...orderData,
        item_count: _count.items
      };
    });

    res.status(200).json({
      status: 'success',
      results: formattedOrders.length,
      total,
      data: { orders: formattedOrders }
    });
  } catch (error) {
    next(error);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const order = await prisma.order.findUnique({
      where: { order_id: parseInt(id) }, // FIX: PK is order_id
      include: {
        items: true,
        supplier: true,
        buyer: true,
        payments: true,   // FIX: relation name is 'payments' not 'payment_records'
        shipments: true    // FIX: relation name is 'shipments' not 'shipment_info'
      }
    });

    if (!order) {
      return next(new AppError('Order not found', 404));
    }

    // FIX: Check buyer via user_id, supplier via supplier.user_id
    const isBuyer = order.user_id === userId;
    const isSupplier = order.supplier.user_id === userId;

    if (!isBuyer && !isSupplier) {
      return next(new AppError('Not authorized to view this order', 403));
    }

    res.status(200).json({
      status: 'success',
      data: { order }
    });
  } catch (error) {
    next(error);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;
    const role = req.user.role;

    const order = await prisma.order.findUnique({
      where: { order_id: parseInt(id) }, // FIX: PK is order_id
      include: { supplier: true }
    });

    if (!order) {
      return next(new AppError('Order not found', 404));
    }

    // Check authorization
    const isBuyer = order.user_id === userId;
    const isSupplier = order.supplier.user_id === userId;

    if (!isBuyer && !isSupplier) {
      return next(new AppError('Not authorized to update this order', 403));
    }

    // Validation logic for status transitions
    let validTransition = false;
    
    if (role === 'SUPPLIER' && isSupplier) {
      if (order.status === 'PLACED' && status === 'CONFIRMED') validTransition = true;
      else if (order.status === 'CONFIRMED' && status === 'IN_PRODUCTION') validTransition = true;
      else if (order.status === 'IN_PRODUCTION' && status === 'SHIPPED') validTransition = true;
    } else if (role === 'BUYER' && isBuyer) {
      if (order.status === 'SHIPPED' && status === 'DELIVERED') validTransition = true;
    }
    
    // Both can set CANCELLED (with restrictions based on current status)
    if (status === 'CANCELLED') {
      if (order.status === 'PLACED' || order.status === 'CONFIRMED') {
         validTransition = true;
      }
    }

    if (!validTransition) {
      return next(new AppError(`Invalid status transition from ${order.status} to ${status} for role ${role}`, 400));
    }

    const updatedOrder = await prisma.order.update({
      where: { order_id: parseInt(id) }, // FIX: PK is order_id
      data: { status }
    });

    res.status(200).json({
      status: 'success',
      data: { order: updatedOrder }
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const order = await prisma.order.findUnique({
      where: { order_id: parseInt(id) }, // FIX: PK is order_id
      include: { supplier: true }
    });

    if (!order) {
      return next(new AppError('Order not found', 404));
    }

    const isBuyer = order.user_id === userId;
    const isSupplier = order.supplier.user_id === userId;

    if (!isBuyer && !isSupplier) {
      return next(new AppError('Not authorized to cancel this order', 403));
    }

    if (order.status !== 'PLACED' && order.status !== 'CONFIRMED') {
       return next(new AppError('Only PLACED or CONFIRMED orders can be cancelled', 400));
    }

    const updatedOrder = await prisma.order.update({
      where: { order_id: parseInt(id) },
      data: { status: 'CANCELLED' }
    });

    res.status(200).json({
      status: 'success',
      data: { order: updatedOrder }
    });
  } catch (error) {
    next(error);
  }
};
