const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

const getAllSuppliers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { city, state, category_id, verification_status, min_rating, company_name } = req.query;

    const where = {};
    where.role = 'SUPPLIER';

    if (req.user && req.user.role === 'BUYER') {
        where.supplier = {
            verification_status: 'VERIFIED'
        };
    } else if (verification_status) {
        where.supplier = {
            ...where.supplier,
            verification_status
        };
    }

    if (city) {
        where.supplier = { ...where.supplier, city: { equals: city, mode: 'insensitive' } };
    }
    if (state) {
        where.supplier = { ...where.supplier, state: { equals: state, mode: 'insensitive' } };
    }
    if (min_rating) {
        where.supplier = { ...where.supplier, rating: { gte: parseFloat(min_rating) } };
    }
    if (category_id) {
        where.supplier = {
            ...where.supplier,
            capabilities: {
                some: {
                    category_id: parseInt(category_id)
                }
            }
        };
    }
    
    if (company_name) {
        where.company_name = {
            contains: company_name,
            mode: 'insensitive'
        };
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          company_name: true,
          email: true,
          phone: true,
          supplier: {
            select: {
              id: true,
              address: true,
              city: true,
              state: true,
              pincode: true,
              rating: true,
              verification_status: true,
              capabilities: {
                include: {
                  category: true
                }
              }
            }
          }
        }
      }),
      prisma.user.count({ where })
    ]);

    const formattedSuppliers = users.map(u => ({
        id: u.id,
        company_name: u.company_name,
        email: u.email,
        phone: u.phone,
        ...u.supplier
    }));

    res.status(200).json({
      data: formattedSuppliers,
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

const getSupplierById = async (req, res, next) => {
    try {
        const id = parseInt(req.params.id);
        
        const user = await prisma.user.findFirst({
            where: {
                id,
                role: 'SUPPLIER'
            },
            select: {
                id: true,
                company_name: true,
                email: true,
                phone: true,
                supplier: {
                    include: {
                        capabilities: {
                            include: {
                                category: true
                            }
                        },
                        reviews: {
                            take: 10,
                            orderBy: {
                                created_at: 'desc'
                            },
                            include: {
                                buyer: {
                                    include: {
                                        user: {
                                            select: {
                                                company_name: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        if (!user || !user.supplier) {
            return next(new AppError('Supplier not found', 404));
        }

        const supplierProfile = {
            id: user.id,
            company_name: user.company_name,
            email: user.email,
            phone: user.phone,
            ...user.supplier
        };

        res.status(200).json({ data: supplierProfile });
    } catch (error) {
        next(error);
    }
};

const updateSupplierProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { company_name, phone, gst_number, address, city, state, pincode } = req.body;

        const updateData = {};
        if (company_name) updateData.company_name = company_name;
        if (phone) updateData.phone = phone;

        let updatedUser;
        await prisma.$transaction(async (tx) => {
            if (Object.keys(updateData).length > 0) {
                updatedUser = await tx.user.update({
                    where: { id: userId },
                    data: updateData
                });
            }

            const supplierData = {};
            if (gst_number) supplierData.gst_number = gst_number;
            if (address) supplierData.address = address;
            if (city) supplierData.city = city;
            if (state) supplierData.state = state;
            if (pincode) supplierData.pincode = pincode;

            if (Object.keys(supplierData).length > 0) {
                await tx.supplier.update({
                    where: { user_id: userId },
                    data: supplierData
                });
            }
        });

        const finalProfile = await prisma.user.findUnique({
            where: { id: userId },
            include: { supplier: true }
        });

        res.status(200).json({ data: finalProfile, message: 'Profile updated successfully' });
    } catch (error) {
        next(error);
    }
};

const addCapability = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { category_id, machines, certifications, minimum_order_qty, lead_time_days, description } = req.body;

        const supplier = await prisma.supplier.findUnique({
            where: { user_id: userId }
        });

        if (!supplier) {
            return next(new AppError('Supplier profile not found', 404));
        }

        const capability = await prisma.supplierCapability.create({
            data: {
                supplier_id: supplier.id,
                category_id: parseInt(category_id),
                machines,
                certifications,
                minimum_order_qty: minimum_order_qty ? parseInt(minimum_order_qty) : null,
                lead_time_days: lead_time_days ? parseInt(lead_time_days) : null,
                description
            }
        });

        res.status(201).json({ data: capability, message: 'Capability added successfully' });
    } catch (error) {
        next(error);
    }
};

const removeCapability = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const capabilityId = parseInt(req.params.id);

        const supplier = await prisma.supplier.findUnique({
            where: { user_id: userId }
        });

        if (!supplier) {
            return next(new AppError('Supplier profile not found', 404));
        }

        const capability = await prisma.supplierCapability.findUnique({
            where: { id: capabilityId }
        });

        if (!capability || capability.supplier_id !== supplier.id) {
            return next(new AppError('Capability not found or unauthorized', 404));
        }

        await prisma.supplierCapability.delete({
            where: { id: capabilityId }
        });

        res.status(200).json({ message: 'Capability removed successfully' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllSuppliers,
    getSupplierById,
    updateSupplierProfile,
    addCapability,
    removeCapability
};
