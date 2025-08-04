const router = require('express').Router();
const authGuard = require('../middlewares/auth');    
const {
    getAllactivityLogs,
    getMyactivityLogs,
    getactivityLogsByAction,
    getactivityLogStats,
    deleteOldactivityLogs
} = require('../controllers/activityLog');     

console.log("✅ routes/activityLogs.js loaded");


// Activity log routes
router.get('/', authGuard,getAllactivityLogs);
router.get('/my-logs', authGuard,getMyactivityLogs);
router.get('/action/:action', authGuard,getactivityLogsByAction);
router.get('/stats', authGuard,getactivityLogStats);
router.delete('/cleanup', authGuard,deleteOldactivityLogs);

module.exports = router;
