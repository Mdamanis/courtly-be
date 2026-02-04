const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken, isMitra } = require('../middleware/authMiddleware');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected routes (Baris 8 dan seterusnya)
router.get('/profile', verifyToken, authController.getProfile);
router.get('/mitra/venue', verifyToken, isMitra, authController.getMitraVenue);
router.put('/mitra/profile', verifyToken, isMitra, authController.updateMitraProfile);

module.exports = router;