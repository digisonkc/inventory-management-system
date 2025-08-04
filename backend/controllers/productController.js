const { Product, Transaction, User, ActivityLog } = require('../models');
const { Op } = require('sequelize');

// Helper function for activity logging
const logActivity = async (userId, action, details) => {
    try {
        await ActivityLog.create({
            userId: userId,
            action: action,
            details: details,
            timestamp: new Date()
        });
    } catch (error) {
        console.error("Error logging activity:", error);
    }
};

// Get all products
const getAllProducts = async (req, res) => {
    try {
        const { page = 1, limit = 50, category, search } = req.query;
        const offset = (page - 1) * limit;

        // Build where conditions
        const whereConditions = { isActive: true };

        if (category) {
            whereConditions.category = category;
        }

        if (search) {
            whereConditions[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { sku: { [Op.like]: `%${search}%` } },
                { description: { [Op.like]: `%${search}%` } }
            ];
        }

        const { count, rows } = await Product.findAndCountAll({
            where: whereConditions,
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        return res.status(200).json({
            success: true,
            message: "Products retrieved successfully",
            data: {
                products: rows,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            }
        });
    } catch (error) {
        console.error("Get products error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve products",
            error: error.message
        });
    }
};

// Get single product by ID
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const product = await Product.findOne({
            where: { id: id, isActive: true },
            include: [
                {
                    model: Transaction,
                    as: 'transactions',
                    limit: 10,
                    order: [['createdAt', 'DESC']],
                    include: [
                        {
                            model: User,
                            as: 'user',
                            attributes: ['username']
                        }
                    ]
                }
            ]
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product retrieved successfully",
            data: product
        });
    } catch (error) {
        console.error("Get product error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve product",
            error: error.message
        });
    }
};

// Create new product


const createProduct = async (req, res) => {
    console.log('hello')
    try {
        const { name, description, sku, price, quantity, minQuantity, category } = req.body;
        console.log("➡️  Incoming request method:", req.method);
        console.log("➡️  Incoming request headers:", req.headers);
        console.log("➡️  Incoming request body:", req.body);


        // Validation
        if (!name || !sku || price === undefined || quantity === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, SKU, price, and quantity are required"
            });
        }

        // Check if SKU already exists
        const existingProduct = await Product.findOne({
            where: { sku: sku }
        });

        if (existingProduct) {
            return res.status(409).json({
                success: false,
                message: "Product with this SKU already exists"
            });
        }

        // Create product
        const product = await Product.create({
            name,
            description,
            sku,
            price: parseFloat(price),
            quantity: parseInt(quantity),
            minQuantity: parseInt(minQuantity) || 0,
            category
        });

        // // Log activity
        // await logActivity(req.user.id, "PRODUCT_ADDED", `Product created: ${name} (SKU: ${sku})`);

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            data: product
        });
    } catch (error) {
        console.error("Create product error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create product",
            error: error.message
        });
    }
};

// Update product
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, sku, price, quantity, minQuantity, category } = req.body;

        const product = await Product.findOne({
            where: { id: id, isActive: true }
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Check if SKU already exists for another product
        if (sku && sku !== product.sku) {
            const existingProduct = await Product.findOne({
                where: { 
                    sku: sku,
                    id: { [Op.ne]: id }
                }
            });

            if (existingProduct) {
                return res.status(409).json({
                    success: false,
                    message: "SKU already exists for another product"
                });
            }
        }

        // Update product
        const updatedProduct = await product.update({
            name: name || product.name,
            description: description !== undefined ? description : product.description,
            sku: sku || product.sku,
            price: price !== undefined ? parseFloat(price) : product.price,
            quantity: quantity !== undefined ? parseInt(quantity) : product.quantity,
            minQuantity: minQuantity !== undefined ? parseInt(minQuantity) : product.minQuantity,
            category: category !== undefined ? category : product.category
        });

        // Log activity
        await logActivity(req.user.id, "PRODUCT_UPDATED", `Product updated: ${updatedProduct.name} (SKU: ${updatedProduct.sku})`);

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: updatedProduct
        });
    } catch (error) {
        console.error("Update product error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update product",
            error: error.message
        });
    }
};

// Delete product (soft delete)
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await Product.findOne({
            where: { id: id, isActive: true }
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Soft delete
        await product.update({ isActive: false });

        // Log activity
        await logActivity(req.user.id, "PRODUCT_DELETED", `Product deleted: ${product.name} (SKU: ${product.sku})`);

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });
    } catch (error) {
        console.error("Delete product error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete product",
            error: error.message
        });
    }
};

// Get low stock products
const getLowStockProducts = async (req, res) => {
    try {
        const lowStockProducts = await Product.findAll({
            where: {
                isActive: true,
                quantity: {
                    [Op.lte]: sequelize.col('minQuantity')
                }
            },
            order: [['quantity', 'ASC']]
        });

        return res.status(200).json({
            success: true,
            message: "Low stock products retrieved successfully",
            data: lowStockProducts
        });
    } catch (error) {
        console.error("Get low stock products error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve low stock products",
            error: error.message
        });
    }
};

// Get product categories
const getProductCategories = async (req, res) => {
    try {
        const categories = await Product.findAll({
            attributes: [
                'category',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            where: { isActive: true },
            group: ['category'],
            order: [['category', 'ASC']]
        });

        return res.status(200).json({
            success: true,
            message: "Product categories retrieved successfully",
            data: categories.map(cat => ({
                category: cat.category || 'Uncategorized',
                count: parseInt(cat.dataValues.count)
            }))
        });
    } catch (error) {
        console.error("Get categories error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve categories",
            error: error.message
        });
    }
};

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStockProducts,
    getProductCategories
};
