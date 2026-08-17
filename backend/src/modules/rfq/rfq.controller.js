const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

exports.createRfq = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category_id,
      quantity,
      unit,
      quality_spec,
      delivery_location,
      required_delivery_date,
      items
    } = req.body;

    const rfq = await prisma.$transaction(async (tx) => {
      const newRfq = await tx.rfqRequirement.create({
        data: {
          user_id: req.user.id,
          title,
          description,
          category_id,
          quantity,
          unit,
          quality_spec,
          delivery_location,
          required_delivery_date: new Date(required_delivery_date),
          status: 'DRAFT',
          items: {
            create: items.map(item => ({
              product_name: item.product_name,
              specifications: item.specifications,
              quantity: item.quantity,
              unit: item.unit,
              additional_notes: item.additional_notes
            }))
          }
        },
        include: {
          items: true
        }
      });
      return newRfq;
    });

    res.status(201).json({
      success: true,
      data: rfq
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllRfqs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { status, category_id } = req.query;

    const where = {};
    
    if (req.user.role === 'BUYER') {
      where.user_id = req.user.id;
    } else if (req.user.role === 'SUPPLIER') {
      where.status = 'PUBLISHED';
    }

    if (status) where.status = status;
    if (category_id) where.category_id = parseInt(category_id);

    const [total, rfqs] = await Promise.all([
      prisma.rfqRequirement.count({ where }),
      prisma.rfqRequirement.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: {
            select: { name: true }
          },
          _count: {
            select: { items: true }
          }
        },
        orderBy: { created_at: 'desc' }
      })
    ]);

    res.status(200).json({
      success: true,
      data: rfqs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getRfqById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const rfq = await prisma.rfqRequirement.findUnique({
      where: { id: parseInt(id) },
      include: {
        items: true,
        category: true,
        user: {
          select: { name: true, email: true }
        },
        quotes: req.user.role === 'BUYER' ? true : false
      }
    });

    if (!rfq) {
      throw new AppError('RFQ not found', 404);
    }

    if (req.user.role === 'BUYER' && rfq.user_id !== req.user.id) {
      throw new AppError('Not authorized to access this RFQ', 403);
    }

    if (req.user.role === 'SUPPLIER' && rfq.status !== 'PUBLISHED') {
      throw new AppError('RFQ is not available', 403);
    }

    res.status(200).json({
      success: true,
      data: rfq
    });
  } catch (error) {
    next(error);
  }
};

exports.updateRfq = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const existingRfq = await prisma.rfqRequirement.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingRfq) {
      throw new AppError('RFQ not found', 404);
    }

    if (existingRfq.user_id !== req.user.id) {
      throw new AppError('Not authorized to update this RFQ', 403);
    }

    if (existingRfq.status !== 'DRAFT') {
      throw new AppError('Only DRAFT RFQs can be updated', 400);
    }

    const {
      title,
      description,
      category_id,
      quantity,
      unit,
      quality_spec,
      delivery_location,
      required_delivery_date
    } = req.body;

    const rfq = await prisma.rfqRequirement.update({
      where: { id: parseInt(id) },
      data: {
        title,
        description,
        category_id,
        quantity,
        unit,
        quality_spec,
        delivery_location,
        required_delivery_date: required_delivery_date ? new Date(required_delivery_date) : undefined
      }
    });

    res.status(200).json({
      success: true,
      data: rfq
    });
  } catch (error) {
    next(error);
  }
};

exports.publishRfq = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const existingRfq = await prisma.rfqRequirement.findUnique({
      where: { id: parseInt(id) },
      include: { _count: { select: { items: true } } }
    });

    if (!existingRfq) {
      throw new AppError('RFQ not found', 404);
    }

    if (existingRfq.user_id !== req.user.id) {
      throw new AppError('Not authorized to publish this RFQ', 403);
    }

    if (existingRfq.status !== 'DRAFT') {
      throw new AppError('Only DRAFT RFQs can be published', 400);
    }

    if (existingRfq._count.items === 0) {
      throw new AppError('Cannot publish an RFQ without items', 400);
    }

    const rfq = await prisma.rfqRequirement.update({
      where: { id: parseInt(id) },
      data: { status: 'PUBLISHED' }
    });

    res.status(200).json({
      success: true,
      data: rfq
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteRfq = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const existingRfq = await prisma.rfqRequirement.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingRfq) {
      throw new AppError('RFQ not found', 404);
    }

    if (existingRfq.user_id !== req.user.id) {
      throw new AppError('Not authorized to delete this RFQ', 403);
    }

    if (existingRfq.status !== 'DRAFT') {
      throw new AppError('Only DRAFT RFQs can be deleted', 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.rfqItem.deleteMany({
        where: { rfq_id: parseInt(id) }
      });
      await tx.rfqRequirement.delete({
        where: { id: parseInt(id) }
      });
    });

    res.status(200).json({
      success: true,
      message: 'RFQ deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
