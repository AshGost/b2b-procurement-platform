const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

const createReview = async (req, res, next) => {
  try {
    const { order_id, rating, review_text } = req.body;
    const userId = req.user.user_id;

    // Verify buyer owns the order and it's delivered
    const order = await prisma.order.findUnique({
      where: { order_id },
      include: { supplier: true },
    });

    if (!order) {
      return next(new AppError('Order not found', 404));
    }

    if (order.user_id !== userId) {
      return next(new AppError('You do not own this order', 403));
    }

    if (order.status !== 'DELIVERED') {
      return next(new AppError('Order must be DELIVERED to review', 400));
    }

    // Verify no existing review
    const existingReview = await prisma.review.findFirst({
      where: { order_id },
    });

    if (existingReview) {
      return next(new AppError('Review already exists for this order', 400));
    }

    const supplierId = order.supplier_id;

    // Create review
    const review = await prisma.review.create({
      data: {
        user_id: userId,
        supplier_id: supplierId,
        order_id,
        rating,
        review_text,
      },
    });

    // Update supplier average rating
    const allReviews = await prisma.review.findMany({
      where: { supplier_id: supplierId },
    });

    const averageRating = allReviews.reduce((acc, curr) => acc + curr.rating, 0) / allReviews.length;

    await prisma.supplier.update({
      where: { supplier_id: supplierId },
      data: { rating: averageRating },
    });

    res.status(201).json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

const getReviewsForSupplier = async (req, res, next) => {
  try {
    const supplierId = parseInt(req.params.supplierId, 10);
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { supplier_id: supplierId },
        skip,
        take: limit,
        include: {
          user: {
            select: { name: true }, // assuming user has a name field
          },
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.review.count({ where: { supplier_id: supplierId } }),
    ]);

    const supplier = await prisma.supplier.findUnique({
      where: { supplier_id: supplierId },
      select: { rating: true },
    });

    res.status(200).json({
      success: true,
      data: {
        reviews,
        average_rating: supplier?.rating || null,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getReviewForOrder = async (req, res, next) => {
  try {
    const orderId = parseInt(req.params.orderId, 10);

    const review = await prisma.review.findFirst({
      where: { order_id: orderId },
    });

    if (!review) {
      return next(new AppError('Review not found', 404));
    }

    res.status(200).json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReview,
  getReviewsForSupplier,
  getReviewForOrder,
};
