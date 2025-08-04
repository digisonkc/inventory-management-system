const { Product, Transaction, User, ActivityLog } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');

// Get dashboard data (overview)
const getDashboardData = async (req, res) => {
    try {
        console.log("Dashboard API called");
        
        // Get total products count
        const totalProducts = await Product.count({
            where: { isActive: true }
        });

        // Get low stock products count
        const lowStockProducts = await Product.count({
            where: {
                isActive: true,
                quantity: {
                    [Op.lte]: sequelize.col('minQuantity')
                }
            }
        });

        // Get recent transactions (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const recentTransactions = await Transaction.count({
            where: {
                createdAt: {
                    [Op.gte]: sevenDaysAgo
                }
            }
        });

        // FIXED: Get total stock value - Using proper Sequelize syntax
        let stockValue = 0;
        try {
            const result = await Product.findOne({
                attributes: [
                    [sequelize.fn('SUM', sequelize.literal('quantity * price')), 'totalValue']
                ],
                where: { isActive: true },
                raw: true
            });
            
            stockValue = parseFloat(result?.totalValue || 0);
        } catch (stockError) {
            console.error("Stock value calculation error:", stockError);
            
            // Fallback method - calculate in JavaScript
            const products = await Product.findAll({
                attributes: ['quantity', 'price'],
                where: { isActive: true }
            });
            
            stockValue = products.reduce((total, product) => {
                return total + (parseFloat(product.quantity) * parseFloat(product.price));
            }, 0);
        }

        console.log("Dashboard data calculated successfully:", {
            totalProducts,
            lowStockProducts,
            recentTransactions,
            stockValue
        });

        return res.status(200).json({
            success: true,
            message: "Dashboard data retrieved successfully",
            data: {
                overview: {
                    totalProducts,
                    lowStockProducts,
                    recentTransactions,
                    totalStockValue: parseFloat(stockValue.toFixed(2))
                }
            }
        });
    } catch (error) {
        console.error("Get dashboard data error:", error);
        console.error("Error stack:", error.stack);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard data",
            error: error.message
        });
    }
};

// Get inventory summary (unchanged)
const getInventorySummary = async (req, res) => {
    try {
        // Get products by category
        const productsByCategory = await Product.findAll({
            attributes: [
                'category',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
                [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity']
            ],
            where: { isActive: true },
            group: ['category'],
            raw: true
        });

        // Get top products by quantity
        const topProducts = await Product.findAll({
            attributes: ['name', 'sku', 'quantity', 'minQuantity'],
            where: { isActive: true },
            order: [['quantity', 'DESC']],
            limit: 10
        });

        // Get products needing restock
        const restockNeeded = await Product.findAll({
            attributes: ['name', 'sku', 'quantity', 'minQuantity'],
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
            message: "Inventory summary retrieved successfully",
            data: {
                productsByCategory: productsByCategory.map(item => ({
                    category: item.category || 'Uncategorized',
                    count: parseInt(item.count),
                    totalQuantity: parseInt(item.totalQuantity || 0)
                })),
                topProducts,
                restockNeeded
            }
        });
    } catch (error) {
        console.error("Get inventory summary error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve inventory summary",
            error: error.message
        });
    }
};

// Get transaction statistics (unchanged)
const getTransactionStats = async (req, res) => {
    try {
        const { days = 30 } = req.query;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - parseInt(days));

        // Get transactions by type
        const transactionsByType = await Transaction.findAll({
            attributes: [
                'type',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
                [sequelize.fn('SUM', sequelize.col('quantity')), 'totalQuantity']
            ],
            where: {
                createdAt: {
                    [Op.gte]: startDate
                }
            },
            group: ['type'],
            raw: true
        });

        // Get daily transaction counts (last 7 days)
        const dailyStats = await Transaction.findAll({
            attributes: [
                [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
                'type',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            where: {
                createdAt: {
                    [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                }
            },
            group: ['date', 'type'],
            order: [['date', 'DESC']],
            raw: true
        });

        return res.status(200).json({
            success: true,
            message: "Transaction statistics retrieved successfully",
            data: {
                period: `Last ${days} days`,
                transactionsByType: transactionsByType.map(item => ({
                    type: item.type,
                    count: parseInt(item.count),
                    totalQuantity: parseInt(item.totalQuantity || 0)
                })),
                dailyStats: dailyStats.map(item => ({
                    date: item.date,
                    type: item.type,
                    count: parseInt(item.count)
                }))
            }
        });
    } catch (error) {
        console.error("Get transaction stats error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve transaction statistics",
            error: error.message
        });
    }
};

module.exports = {
    getDashboardData,
    getInventorySummary,
    getTransactionStats
};
