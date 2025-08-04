const router = require('express').Router();

const { login, register } = require('../controllers/authController');

console.log("✅ routes/auth.js loaded");

router.post('/login', login);
router.post('/register', register);

module.exports = router;
