const router = require('express').Router();
const authGuard = require('../middlewares/auth');
const {
    getDashboardData,
    getInventorySummary,
    getTransactionStats
} = require('../controllers/dashboardController');

console.log("✅ routes/dashboard.js loaded");

// Apply authGuard to ALL dashboard routes
router.use(authGuard);

// Dashboard analytics routes (authGuard automatically applied)
router.get('/', getDashboardData);
router.get('/inventory-summary', getInventorySummary);
router.get('/transaction-stats', getTransactionStats);

module.exports = router;
