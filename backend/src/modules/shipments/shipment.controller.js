const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

exports.createShipment = async (req, res, next) => {
  try {
    const { order_id, tracking_number, courier_name, expected_delivery_date } = req.body;
    const userId = req.user.user_id;

    // Verify supplier owns the order
    const supplier = await prisma.supplier.findUnique({ where: { user_id: userId } });
    if (!supplier) return next(new AppError('Supplier profile not found', 404));

    const order = await prisma.order.findUnique({ where: { order_id } });
    if (!order) return next(new AppError('Order not found', 404));
    
    if (order.supplier_id !== supplier.supplier_id) {
      return next(new AppError('Unauthorized: You do not own this order', 403));
    }

    const shipment = await prisma.shipment.create({
      data: {
        order_id,
        tracking_number,
        courier_name,
        expected_delivery_date: expected_delivery_date ? new Date(expected_delivery_date) : null,
        status: 'PREPARING'
      }
    });

    res.status(201).json({ status: 'success', data: shipment });
  } catch (error) {
    next(error);
  }
};

exports.getShipmentForOrder = async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const userId = req.user.user_id;

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { supplier: true }
    });

    if (!order) return next(new AppError('Order not found', 404));

    const isBuyer = order.user_id === userId;
    const isSupplier = order.supplier && order.supplier.user_id === userId;

    if (!isBuyer && !isSupplier) {
      return next(new AppError('Unauthorized to view this shipment', 403));
    }

    const shipments = await prisma.shipment.findMany({ where: { order_id: orderId } });
    res.status(200).json({ status: 'success', data: shipments });
  } catch (error) {
    next(error);
  }
};

exports.updateShipment = async (req, res, next) => {
  try {
    const shipmentId = parseInt(req.params.id);
    const userId = req.user.user_id;
    const updateData = req.body;

    const shipment = await prisma.shipment.findUnique({
      where: { shipment_id: shipmentId },
      include: { order: true }
    });

    if (!shipment) return next(new AppError('Shipment not found', 404));

    const supplier = await prisma.supplier.findUnique({ where: { user_id: userId } });
    if (!supplier || shipment.order.supplier_id !== supplier.supplier_id) {
      return next(new AppError('Unauthorized to update this shipment', 403));
    }

    // Convert dates if present
    if (updateData.shipped_date) updateData.shipped_date = new Date(updateData.shipped_date);
    if (updateData.expected_delivery_date) updateData.expected_delivery_date = new Date(updateData.expected_delivery_date);
    if (updateData.delivered_date) updateData.delivered_date = new Date(updateData.delivered_date);

    const updatedShipment = await prisma.shipment.update({
      where: { shipment_id: shipmentId },
      data: updateData
    });

    res.status(200).json({ status: 'success', data: updatedShipment });
  } catch (error) {
    next(error);
  }
};
