const prisma = require('../../config/database.js');
const { AppError } = require('../../middleware/errorHandler.js');

/**
 * Get all active categories as a tree/flat list with parent info
 * @route GET /api/categories
 * @access Public
 */
exports.getAllCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { status: 'ACTIVE' },
      include: {
        subcategories: true,
        parent_category: true
      }
    });

    res.status(200).json({
      status: 'success',
      data: { categories }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get category by ID
 * @route GET /api/categories/:id
 * @access Public
 */
exports.getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await prisma.category.findUnique({
      where: { category_id: parseInt(id, 10) },
      include: {
        subcategories: true,
        parent_category: true
      }
    });

    if (!category) {
      return next(new AppError('Category not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: { category }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new category
 * @route POST /api/categories
 * @access Private/Admin
 */
exports.createCategory = async (req, res, next) => {
  try {
    const { name, parent_category_id, description } = req.body;

    const category = await prisma.category.create({
      data: {
        name,
        parent_category_id: parent_category_id ? parseInt(parent_category_id, 10) : null,
        description
      }
    });

    res.status(201).json({
      status: 'success',
      data: { category }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing category
 * @route PUT /api/categories/:id
 * @access Private/Admin
 */
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, status } = req.body;

    const existingCategory = await prisma.category.findUnique({
      where: { category_id: parseInt(id, 10) }
    });

    if (!existingCategory) {
      return next(new AppError('Category not found', 404));
    }

    const updatedCategory = await prisma.category.update({
      where: { category_id: parseInt(id, 10) },
      data: {
        name: name !== undefined ? name : existingCategory.name,
        description: description !== undefined ? description : existingCategory.description,
        status: status !== undefined ? status : existingCategory.status
      }
    });

    res.status(200).json({
      status: 'success',
      data: { category: updatedCategory }
    });
  } catch (error) {
    next(error);
  }
};
