const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

const createQuote = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { rfq_id, total_amount, currency, valid_until, payment_terms, delivery_time_days, remarks, items } = req.body;

        // Find supplier by user_id (user_id is @unique on Supplier)
        const supplier = await prisma.supplier.findUnique({
            where: { user_id: userId }
        });

        if (!supplier) {
            return next(new AppError('Supplier profile not found', 404));
        }

        // FIX: Model is rfqRequirement, PK is rfq_id
        const rfq = await prisma.rfqRequirement.findUnique({
            where: { rfq_id: parseInt(rfq_id) }
        });

        if (!rfq) {
            return next(new AppError('RFQ not found', 404));
        }

        if (rfq.status !== 'PUBLISHED' && rfq.status !== 'QUOTED') {
            return next(new AppError('RFQ is not open for quoting', 400));
        }

        // FIX: Use supplier.supplier_id (not supplier.id)
        const existingQuote = await prisma.quote.findFirst({
            where: {
                rfq_id: parseInt(rfq_id),
                supplier_id: supplier.supplier_id
            }
        });

        if (existingQuote) {
            return next(new AppError('You have already submitted a quote for this RFQ', 400));
        }

        const quoteNumber = `QT-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

        await prisma.$transaction(async (tx) => {
            const quote = await tx.quote.create({
                data: {
                    quote_number: quoteNumber,
                    rfq_id: parseInt(rfq_id),
                    supplier_id: supplier.supplier_id, // FIX: use supplier_id PK
                    total_amount,
                    currency,
                    valid_until: new Date(valid_until),
                    payment_terms,
                    delivery_time_days,
                    remarks,
                    status: 'PENDING',
                    items: {
                        create: items.map(item => ({
                            rfq_item_id: item.rfq_item_id,
                            quantity: item.quantity,
                            unit_price: item.unit_price,
                            total_price: item.total_price
                        }))
                    }
                }
            });

            // Update RFQ status to QUOTED
            await tx.rfqRequirement.update({
                where: { rfq_id: parseInt(rfq_id) },
                data: { status: 'QUOTED' }
            });
        });

        res.status(201).json({ message: 'Quote submitted successfully', quote_number: quoteNumber });
    } catch (error) {
        next(error);
    }
};

const getQuotesForRfq = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const rfqId = parseInt(req.params.rfqId);

        // FIX: Verify buyer owns this RFQ by checking user_id directly
        const rfq = await prisma.rfqRequirement.findUnique({
            where: { rfq_id: rfqId }
        });

        if (!rfq || rfq.user_id !== userId) {
            return next(new AppError('RFQ not found or you are not authorized to view its quotes', 404));
        }

        const quotes = await prisma.quote.findMany({
            where: { rfq_id: rfqId },
            include: {
                supplier: {
                    select: {
                        supplier_id: true,
                        company_name: true, // FIX: company_name is on Supplier directly
                        rating: true,
                        city: true
                    }
                },
                items: {
                    include: {
                        rfq_item: {
                            select: { product_name: true, specifications: true }
                        }
                    }
                }
            },
            orderBy: {
                total_amount: 'asc'
            }
        });

        res.status(200).json({ success: true, data: quotes });
    } catch (error) {
        next(error);
    }
};

const getMyQuotes = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const status = req.query.status;

        const supplier = await prisma.supplier.findUnique({
            where: { user_id: userId }
        });

        if (!supplier) return next(new AppError('Supplier not found', 404));

        const where = { supplier_id: supplier.supplier_id }; // FIX: use supplier_id PK
        if (status) where.status = status;

        const [quotes, total] = await Promise.all([
            prisma.quote.findMany({
                where,
                skip,
                take: limit,
                include: {
                    rfq: {
                        select: {
                            title: true,
                            user: { // FIX: relation is 'user', not 'buyer'
                                select: { name: true }
                            }
                        }
                    }
                },
                orderBy: { created_at: 'desc' }
            }),
            prisma.quote.count({ where })
        ]);

        const formattedQuotes = quotes.map(q => ({
            ...q,
            rfq: {
                title: q.rfq.title,
                buyer_name: q.rfq.user.name // FIX: user.name instead of buyer.user.company_name
            }
        }));

        res.status(200).json({
            success: true,
            data: formattedQuotes,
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

const acceptQuote = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const quoteId = parseInt(req.params.id);

        // FIX: Find quote by quote_id PK, include rfq
        const quote = await prisma.quote.findUnique({
            where: { quote_id: quoteId },
            include: { rfq: true }
        });

        if (!quote) return next(new AppError('Quote not found', 404));

        // FIX: Check ownership via rfq.user_id
        if (quote.rfq.user_id !== userId) {
            return next(new AppError('You are not authorized to accept this quote', 403));
        }

        if (quote.rfq.status === 'CLOSED') {
            return next(new AppError('This RFQ is already closed', 400));
        }

        await prisma.$transaction(async (tx) => {
            // Accept this quote
            await tx.quote.update({
                where: { quote_id: quoteId },
                data: { status: 'ACCEPTED' }
            });

            // Reject all other quotes for same RFQ
            await tx.quote.updateMany({
                where: { 
                    rfq_id: quote.rfq_id,
                    quote_id: { not: quoteId }
                },
                data: { status: 'REJECTED' }
            });

            // Close the RFQ
            await tx.rfqRequirement.update({
                where: { rfq_id: quote.rfq_id },
                data: { status: 'CLOSED' }
            });
        });

        res.status(200).json({ success: true, message: 'Quote accepted successfully' });
    } catch (error) {
        next(error);
    }
};

const rejectQuote = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const quoteId = parseInt(req.params.id);

        // FIX: Find quote by quote_id PK
        const quote = await prisma.quote.findUnique({
            where: { quote_id: quoteId },
            include: { rfq: true }
        });

        if (!quote) return next(new AppError('Quote not found', 404));

        // FIX: Check ownership via rfq.user_id
        if (quote.rfq.user_id !== userId) {
            return next(new AppError('You are not authorized to reject this quote', 403));
        }

        await prisma.quote.update({
            where: { quote_id: quoteId },
            data: { status: 'REJECTED' }
        });

        res.status(200).json({ success: true, message: 'Quote rejected successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createQuote,
    getQuotesForRfq,
    getMyQuotes,
    acceptQuote,
    rejectQuote
};
