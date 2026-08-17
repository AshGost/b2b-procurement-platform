const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

// Create inspection report after delivery
exports.createInspection = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { order_id, inspector_notes, items } = req.body;

    // Verify order exists and buyer owns it
    const order = await prisma.order.findUnique({
      where: { order_id: parseInt(order_id) },
      include: { items: true }
    });

    if (!order) return next(new AppError('Order not found', 404));
    if (order.user_id !== userId) return next(new AppError('Not authorized', 403));
    if (order.status !== 'DELIVERED') {
      return next(new AppError('Order must be DELIVERED before inspection', 400));
    }

    // Check no existing inspection
    const existing = await prisma.inspection.findFirst({
      where: { order_id: parseInt(order_id) }
    });
    if (existing) return next(new AppError('Inspection already exists for this order', 400));

    // Validate each item belongs to this order
    const orderItemIds = order.items.map(i => i.order_item_id);
    for (const item of items) {
      if (!orderItemIds.includes(item.order_item_id)) {
        return next(new AppError(`Order item ${item.order_item_id} does not belong to this order`, 400));
      }
    }

    const hasDefects = items.some(i => i.is_defective);

    const inspection = await prisma.inspection.create({
      data: {
        order_id: parseInt(order_id),
        inspector_notes: inspector_notes || null,
        status: hasDefects ? 'COMPLETED' : 'COMPLETED',
        items: {
          create: items.map(item => ({
            order_item_id: item.order_item_id,
            ordered_qty: item.ordered_qty,
            received_qty: item.received_qty,
            defective_qty: item.defective_qty || 0,
            defect_type: item.defect_type || null,
            defect_description: item.defect_description || null,
            is_defective: item.is_defective || false
          }))
        }
      },
      include: { items: true }
    });

    res.status(201).json({
      success: true,
      data: inspection,
      has_defects: hasDefects,
      message: hasDefects
        ? 'Inspection completed. Defects found — you may raise a dispute.'
        : 'Inspection completed. No defects found.'
    });
  } catch (error) {
    next(error);
  }
};

// Get inspection for an order
exports.getInspectionForOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const orderId = parseInt(req.params.orderId);

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { supplier: true }
    });

    if (!order) return next(new AppError('Order not found', 404));

    const isBuyer = order.user_id === userId;
    const isSupplier = order.supplier.user_id === userId;
    if (!isBuyer && !isSupplier) return next(new AppError('Not authorized', 403));

    const inspection = await prisma.inspection.findFirst({
      where: { order_id: orderId },
      include: {
        items: {
          include: {
            order_item: true
          }
        }
      }
    });

    if (!inspection) return next(new AppError('No inspection found for this order', 404));

    res.status(200).json({ success: true, data: inspection });
  } catch (error) {
    next(error);
  }
};
