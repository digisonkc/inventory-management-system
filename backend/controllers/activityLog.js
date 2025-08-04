const { activityLog, User } = require("../models");

// Create activity log (Internal function - usually called by other controllers)
const createactivityLog = async (userId, action, details = null, req = null) => {
    try {
        const logData = {
            userId,
            action,
            details,
            timestamp: new Date(),
            ipAddress: req ? req.ip || req.connection.remoteAddress : null,
            userAgent: req ? req.get('User-Agent') : null
        };

        await activityLog.create(logData);
    } catch (error) {
        console.error('Error creating activity log:', error);
    }
};

// Get all activity logs (for business owner)
const getAllactivityLogs = async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        const offset = (page - 1) * limit;

        const { count, rows } = await ActivityLog.findAndCountAll({
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['username', 'email', 'role']
                }
            ],
            order: [['timestamp', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Format response
        const formattedLogs = rows.map(log => ({
            id: log.id,
            action: log.action,
            details: log.details,
            timestamp: log.timestamp,
            user: log.user ? log.user.username : 'System',
            userEmail: log.user ? log.user.email : null,
            ipAddress: log.ipAddress
        }));

        return res.status(200).json({
            success: true,
            message: "All activity logs retrieved successfully",
            data: {
                logs: formattedLogs,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            }
        });

    } catch (error) {
        console.error("Get all activity logs error:", error);
        return res.status(500).json({
            success: false,
            message: "Error fetching activity logs",
            error: error.message
        });
    }
};

// Get user's own activity logs
const getMyactivityLogs = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 50 } = req.query;
        const offset = (page - 1) * limit;

        const { count, rows } = await ActivityLog.findAndCountAll({
            where: { userId: userId },
            order: [['timestamp', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Format response
        const formattedLogs = rows.map(log => ({
            id: log.id,
            action: log.action,
            details: log.details,
            timestamp: log.timestamp,
            ipAddress: log.ipAddress
        }));

        return res.status(200).json({
            success: true,
            message: "Your activity logs retrieved successfully",
            data: {
                logs: formattedLogs,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            }
        });

    } catch (error) {
        console.error("Get my activity logs error:", error);
        return res.status(500).json({
            success: false,
            message: "Error fetching your activity logs",
            error: error.message
        });
    }
};

// Get activity logs by action type
const getactivityLogsByAction = async (req, res) => {
    try {
        const { action } = req.params;
        const { page = 1, limit = 50 } = req.query;
        const offset = (page - 1) * limit;

        // Validate action type for inventory system
        const validActions = [
            'USER_REGISTERED', 'USER_LOGIN', 'USER_LOGOUT', 'PROFILE_UPDATED',
            'PRODUCT_ADDED', 'PRODUCT_UPDATED', 'PRODUCT_DELETED', 
            'STOCK_IN', 'STOCK_OUT', 
            'DASHBOARD_VIEWED'
        ];
        
        if (!validActions.includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Invalid action type!"
            });
        }

        const { count, rows } = await ActivityLog.findAndCountAll({
            where: { action: action },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['username', 'email']
                }
            ],
            order: [['timestamp', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Format response
        const formattedLogs = rows.map(log => ({
            id: log.id,
            details: log.details,
            timestamp: log.timestamp,
            user: log.user ? log.user.username : 'System',
            userEmail: log.user ? log.user.email : null,
            ipAddress: log.ipAddress
        }));

        return res.status(200).json({
            success: true,
            message: `Activity logs for ${action} retrieved successfully`,
            data: {
                action: action,
                logs: formattedLogs,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            }
        });

    } catch (error) {
        console.error("Get activity logs by action error:", error);
        return res.status(500).json({
            success: false,
            message: "Error fetching activity logs by action",
            error: error.message
        });
    }
};

// Get activity log statistics
const getactivityLogStats = async (req, res) => {
    try {
        const { Op } = require('sequelize');
        const { sequelize } = require('../config/database');

        // Get total logs count
        const totalLogs = await ActivityLog.count();

        // Get logs count by action
        const logsByAction = await ActivityLog.findAll({
            attributes: [
                'action',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['action'],
            order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']]
        });

        // Get recent activity (last 24 hours)
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        const recentActivity = await ActivityLog.count({
            where: {
                timestamp: {
                    [Op.gte]: yesterday
                }
            }
        });

        return res.status(200).json({
            success: true,
            message: "Activity log statistics retrieved successfully",
            data: {
                overview: {
                    totalLogs,
                    recentActivity
                },
                logsByAction: logsByAction.map(item => ({
                    action: item.action,
                    count: parseInt(item.dataValues.count)
                }))
            }
        });

    } catch (error) {
        console.error("Get activity log stats error:", error);
        return res.status(500).json({
            success: false,
            message: "Error fetching activity log statistics",
            error: error.message
        });
    }
};

// Delete old activity logs (cleanup)
const deleteOldactivityLogs = async (req, res) => {
    try {
        const { days = 90 } = req.body; // Default to 90 days
        const { Op } = require('sequelize');

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        const deletedCount = await ActivityLog.destroy({
            where: {
                timestamp: {
                    [Op.lt]: cutoffDate
                }
            }
        });

        // Log the cleanup activity
        await createActivityLog(
            req.user.id, 
            "LOGS_CLEANUP", 
            `Deleted ${deletedCount} activity logs older than ${days} days`,
            req
        );

        return res.status(200).json({
            success: true,
            message: `Successfully deleted ${deletedCount} old activity logs`,
            data: {
                deletedCount: deletedCount,
                cutoffDate: cutoffDate,
                daysOld: days
            }
        });

    } catch (error) {
        console.error("Delete old activity logs error:", error);
        return res.status(500).json({
            success: false,
            message: "Error deleting old activity logs",
            error: error.message
        });
    }
};

module.exports = {
    createactivityLog,
    getAllactivityLogs,
    getMyactivityLogs,
    getactivityLogsByAction,
    getactivityLogStats,
    deleteOldactivityLogs
};
