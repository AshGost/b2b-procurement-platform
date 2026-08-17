const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');
const { Decimal } = require('@prisma/client/runtime/library');

// Raise a dispute from an inspection
// CORE BUSINESS LOGIC: Deterministic financial calculation
exports.raiseDispute = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { order_id, inspection_id, sector, items } = req.body;

    // Verify order and ownership
    const order = await prisma.order.findUnique({
      where: { order_id: parseInt(order_id) },
      include: { items: true }
    });

    if (!order) return next(new AppError('Order not found', 404));
    if (order.user_id !== userId) return next(new AppError('Not authorized', 403));

    // Verify inspection exists and has defects
    const inspection = await prisma.inspection.findUnique({
      where: { inspection_id: parseInt(inspection_id) },
      include: { items: true }
    });

    if (!inspection) return next(new AppError('Inspection not found', 404));
    if (inspection.order_id !== parseInt(order_id)) {
      return next(new AppError('Inspection does not belong to this order', 400));
    }

    // Check no existing dispute
    const existingDispute = await prisma.dispute.findFirst({
      where: { order_id: parseInt(order_id) }
    });
    if (existingDispute) return next(new AppError('Dispute already exists for this order', 400));

    // Build order items lookup for unit prices
    const orderItemMap = {};
    for (const item of order.items) {
      orderItemMap[item.order_item_id] = item;
    }

    // ============================================
    // DETERMINISTIC FINANCIAL CALCULATION
    // AI must NOT calculate money. This is pure math.
    // deduction_per_item = defective_qty × unit_price
    // total_deduction = Σ(deduction_per_item)
    // ============================================

    let totalDeduction = 0;
    const disputeItems = [];

    for (const item of items) {
      const orderItem = orderItemMap[item.order_item_id];
      if (!orderItem) {
        return next(new AppError(`Order item ${item.order_item_id} not found`, 400));
      }

      const defectiveQty = parseFloat(item.defective_qty);
      const unitPrice = parseFloat(orderItem.unit_price);
      const deductionAmount = defectiveQty * unitPrice;

      // Validate: defective qty cannot exceed ordered qty
      if (defectiveQty > parseFloat(orderItem.quantity)) {
        return next(new AppError(
          `Defective quantity (${defectiveQty}) cannot exceed ordered quantity (${orderItem.quantity}) for item ${orderItem.product_name}`,
          400
        ));
      }

      totalDeduction += deductionAmount;

      disputeItems.push({
        order_item_id: item.order_item_id,
        defect_type: item.defect_type,
        ordered_qty: parseFloat(orderItem.quantity),
        received_qty: parseFloat(item.received_qty),
        defective_qty: defectiveQty,
        unit_price: unitPrice,
        deduction_amount: deductionAmount
      });
    }

    // Validate total deduction doesn't exceed order total
    const orderTotal = parseFloat(order.total_amount);
    if (totalDeduction > orderTotal) {
      return next(new AppError('Total deduction cannot exceed order amount', 400));
    }

    const finalAmount = orderTotal - totalDeduction;

    // Create dispute + items + settlement in one transaction
    const result = await prisma.$transaction(async (tx) => {
      const dispute = await tx.dispute.create({
        data: {
          order_id: parseInt(order_id),
          inspection_id: parseInt(inspection_id),
          sector: sector,
          total_deduction: totalDeduction,
          status: 'OPEN',
          raised_by: userId,
          items: {
            create: disputeItems
          }
        },
        include: { items: true }
      });

      // Auto-create settlement with calculated amounts
      const settlement = await tx.settlement.create({
        data: {
          dispute_id: dispute.dispute_id,
          order_id: parseInt(order_id),
          original_amount: orderTotal,
          deduction_amount: totalDeduction,
          final_amount: finalAmount,
          status: 'PENDING'
        }
      });

      // Mark inspection as disputed
      await tx.inspection.update({
        where: { inspection_id: parseInt(inspection_id) },
        data: { status: 'DISPUTED' }
      });

      return { dispute, settlement };
    });

    res.status(201).json({
      success: true,
      data: {
        dispute: result.dispute,
        settlement: {
          original_amount: orderTotal,
          deduction_amount: totalDeduction,
          final_amount: finalAmount,
          items_breakdown: disputeItems.map(item => ({
            product_name: orderItemMap[item.order_item_id].product_name,
            defective_qty: item.defective_qty,
            unit_price: item.unit_price,
            deduction: item.deduction_amount
          }))
        }
      },
      message: 'Dispute raised successfully. Settlement calculated.'
    });
  } catch (error) {
    next(error);
  }
};

// Get dispute details
exports.getDisputeById = async (req, res, next) => {
  try {
    const disputeId = parseInt(req.params.id);

    const dispute = await prisma.dispute.findUnique({
      where: { dispute_id: disputeId },
      include: {
        items: {
          include: { order_item: true }
        },
        settlement: true,
        order: {
          select: { order_number: true, total_amount: true, user_id: true, supplier_id: true }
        },
        raiser: {
          select: { name: true, email: true }
        }
      }
    });

    if (!dispute) return next(new AppError('Dispute not found', 404));

    res.status(200).json({ success: true, data: dispute });
  } catch (error) {
    next(error);
  }
};

// Get dispute for a specific order
exports.getDisputeForOrder = async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.orderId);

    const dispute = await prisma.dispute.findFirst({
      where: { order_id: orderId },
      include: {
        items: {
          include: { order_item: true }
        },
        settlement: true
      }
    });

    if (!dispute) return next(new AppError('No dispute found for this order', 404));

    res.status(200).json({ success: true, data: dispute });
  } catch (error) {
    next(error);
  }
};

// Resolve dispute (both parties agree)
exports.resolveDispute = async (req, res, next) => {
  try {
    const disputeId = parseInt(req.params.id);

    const dispute = await prisma.dispute.findUnique({
      where: { dispute_id: disputeId },
      include: { settlement: true }
    });

    if (!dispute) return next(new AppError('Dispute not found', 404));
    if (dispute.status !== 'OPEN') {
      return next(new AppError('Dispute is not open', 400));
    }

    await prisma.$transaction(async (tx) => {
      await tx.dispute.update({
        where: { dispute_id: disputeId },
        data: { status: 'RESOLVED', resolved_at: new Date() }
      });

      if (dispute.settlement) {
        await tx.settlement.update({
          where: { settlement_id: dispute.settlement.settlement_id },
          data: { status: 'COMPLETED', settled_at: new Date() }
        });
      }
    });

    res.status(200).json({ success: true, message: 'Dispute resolved. Settlement completed.' });
  } catch (error) {
    next(error);
  }
};

// Supplier rejects dispute
exports.rejectDispute = async (req, res, next) => {
  try {
    const disputeId = parseInt(req.params.id);

    const dispute = await prisma.dispute.findUnique({
      where: { dispute_id: disputeId }
    });

    if (!dispute) return next(new AppError('Dispute not found', 404));
    if (dispute.status !== 'OPEN') {
      return next(new AppError('Dispute is not open', 400));
    }

    await prisma.$transaction(async (tx) => {
      await tx.dispute.update({
        where: { dispute_id: disputeId },
        data: { status: 'REJECTED', resolved_at: new Date() }
      });

      if (dispute.settlement) {
        await tx.settlement.update({
          where: { settlement_id: dispute.settlement.settlement_id },
          data: { status: 'CANCELLED' }
        });
      }
    });

    res.status(200).json({ success: true, message: 'Dispute rejected by supplier.' });
  } catch (error) {
    next(error);
  }
};

// Get settlement for an order
exports.getSettlementForOrder = async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.orderId);

    const settlement = await prisma.settlement.findFirst({
      where: { order_id: orderId },
      include: {
        dispute: {
          include: {
            items: {
              include: { order_item: true }
            }
          }
        }
      }
    });

    if (!settlement) return next(new AppError('No settlement found for this order', 404));

    res.status(200).json({ success: true, data: settlement });
  } catch (error) {
    next(error);
  }
};
