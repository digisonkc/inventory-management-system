const { Transaction, Product, User, activityLog } = require('../models');  
const { sequelize } = require('../config/database');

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

// Add stock (IN transaction)
const addStock = async (req, res) => {
    const t = await sequelize.transaction();
    
    try {
        const { productId, quantity, notes } = req.body;

        // Validation
        if (!productId || !quantity || quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Product ID and positive quantity are required"
            });
        }

        // Find product
        const product = await Product.findOne({
            where: { id: productId, isActive: true },
            transaction: t
        });

        if (!product) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Create transaction record
        const transaction = await Transaction.create({
            productId: productId,
            userId: req.user.id,
            type: 'IN',
            quantity: parseInt(quantity),
            notes: notes || ''
        }, { transaction: t });

        // Update product quantity
        const newQuantity = product.quantity + parseInt(quantity);
        await product.update({
            quantity: newQuantity
        }, { transaction: t });

        await t.commit();

        // Log activity
        await logActivity(req.user.id, "STOCK_IN", `Added ${quantity} units to ${product.name}`);

        return res.status(201).json({
            success: true,
            message: "Stock added successfully",
            data: {
                transaction: transaction,
                newQuantity: newQuantity  // Fixed: use calculated value
            }
        });
    } catch (error) {
        await t.rollback();
        console.error("Add stock error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to add stock",
            error: error.message
        });
    }
};

// Remove stock (OUT transaction)
const removeStock = async (req, res) => {
    const t = await sequelize.transaction();
    
    try {
        const { productId, quantity, notes } = req.body;

        // Validation
        if (!productId || !quantity || quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Product ID and positive quantity are required"
            });
        }

        // Find product
        const product = await Product.findOne({
            where: { id: productId, isActive: true },
            transaction: t
        });

        if (!product) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Check if enough stock available
        if (product.quantity < parseInt(quantity)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: `Insufficient stock. Available: ${product.quantity}, Requested: ${quantity}`
            });
        }

        // Create transaction record
        const transaction = await Transaction.create({
            productId: productId,
            userId: req.user.id,
            type: 'OUT',
            quantity: parseInt(quantity),
            notes: notes || ''
        }, { transaction: t });

        // Update product quantity
        const newQuantity = product.quantity - parseInt(quantity);
        await product.update({
            quantity: newQuantity
        }, { transaction: t });

        await t.commit();

        // Log activity
        await logActivity(req.user.id, "STOCK_OUT", `Removed ${quantity} units from ${product.name}`);

        return res.status(201).json({
            success: true,
            message: "Stock removed successfully",
            data: {
                transaction: transaction,
                newQuantity: newQuantity  // Fixed: use calculated value
            }
        });
    } catch (error) {
        await t.rollback();
        console.error("Remove stock error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to remove stock",
            error: error.message
        });
    }
};

// Get all transactions with pagination
const getAllTransactions = async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        const offset = (page - 1) * limit;

        const { count, rows } = await Transaction.findAndCountAll({
            include: [
                {
                    model: Product,
                    attributes: ['name', 'sku'],
                    as: 'product'
                },
                {
                    model: User,
                    attributes: ['username'],
                    as: 'user'
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        return res.status(200).json({
            success: true,
            message: "Transactions retrieved successfully",
            data: {
                transactions: rows,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            }
        });
    } catch (error) {
        console.error("Get transactions error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve transactions",
            error: error.message
        });
    }
};

// Get transactions for specific product
const getProductTransactions = async (req, res) => {
    try {
        const { productId } = req.params;

        const transactions = await Transaction.findAll({
            where: { productId: productId },
            include: [
                {
                    model: Product,
                    attributes: ['name', 'sku'],
                    as: 'product'
                },
                {
                    model: User,
                    attributes: ['username'],
                    as: 'user'
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            message: "Product transactions retrieved successfully",
            data: transactions
        });
    } catch (error) {
        console.error("Get product transactions error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve product transactions",
            error: error.message
        });
    }
};

module.exports = {
    addStock,
    removeStock,
    getAllTransactions,
    getProductTransactions  // Added missing export
};
