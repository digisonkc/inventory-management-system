const router = require('express').Router();
const authGuard = require('../middlewares/auth');

// Debug: Check authGuard import
console.log("🔍 Debug - transactions authGuard type:", typeof authGuard);

// Debug: Check controller import
console.log("🔍 Debug - Checking transactionController import...");
try {
    const controller = require('../controllers/transactionController');
    console.log("Transaction Controller object:", controller);
    console.log("Available transaction functions:", Object.keys(controller));
} catch (error) {
    console.error("❌ Transaction Controller import failed:", error.message);
}

const {
    addStock,
    removeStock,
    getAllTransactions,
    getProductTransactions
} = require('../controllers/transactionController');

// Debug: Check individual functions
console.log("🔍 Debug - Transaction Function types:");
console.log("addStock:", typeof addStock);
console.log("removeStock:", typeof removeStock);
console.log("getAllTransactions:", typeof getAllTransactions);
console.log("getProductTransactions:", typeof getProductTransactions);

console.log("✅ routes/transactions.js loaded");

router.use(authGuard);

// Stock management routes
router.post('/add-stock', addStock);           
router.post('/remove-stock', removeStock);

// Transaction history routes
router.get('/', getAllTransactions);
router.get('/product/:productId', getProductTransactions);

module.exports = router;
