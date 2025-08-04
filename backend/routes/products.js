const router = require('express').Router();
const authGuard = require('../middlewares/auth');

// Debug: Check authGuard import
console.log("🔍 Debug - authGuard type:", typeof authGuard);

// Debug: Check controller import
console.log("🔍 Debug - Checking productController import...");
try {
    const controller = require('../controllers/productController');
    console.log("Controller object:", controller);
    console.log("Available functions:", Object.keys(controller));
} catch (error) {
    console.error("❌ Controller import failed:", error.message);
}

const {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStockProducts,
    getProductCategories
} = require('../controllers/productController');

// Debug: Check individual functions
console.log("🔍 Debug - Function types:");
console.log("getAllProducts:", typeof getAllProducts);
console.log("getProductById:", typeof getProductById);
console.log("createProduct:", typeof createProduct);
console.log("updateProduct:", typeof updateProduct);
console.log("deleteProduct:", typeof deleteProduct);
console.log("getLowStockProducts:", typeof getLowStockProducts);
console.log("getProductCategories:", typeof getProductCategories);

console.log("✅ routes/products.js loaded");

// All product routes require authentication
router.use(authGuard);

// Product CRUD routes
router.get('/', getAllProducts);
router.get('/categories', getProductCategories);
router.get('/low-stock', getLowStockProducts);
router.get('/:id', getProductById);
router.post('/create', createProduct);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
