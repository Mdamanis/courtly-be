const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Dashboard Stats
router.get('/stats', verifyToken, isAdmin, adminController.getDashboardStats);

// User Management
router.get('/users', verifyToken, isAdmin, adminController.getAllUsers);
router.get('/users/:id', verifyToken, isAdmin, adminController.getUserById);
router.put('/users/:id', verifyToken, isAdmin, adminController.updateUser);
router.delete('/users/:id', verifyToken, isAdmin, adminController.deleteUser);

// Venue Management
router.get('/venues', verifyToken, isAdmin, adminController.getAllVenues);
router.get('/venues/:id', verifyToken, isAdmin, adminController.getVenueById);
router.delete('/venues/:id', verifyToken, isAdmin, adminController.deleteVenue);

// Booking Management
router.get('/bookings', verifyToken, isAdmin, adminController.getAllBookings);
router.put('/bookings/:id/status', verifyToken, isAdmin, adminController.updateBookingStatus);

// Reports
router.get('/reports/revenue', verifyToken, isAdmin, adminController.getRevenueReport);
router.get('/reports/bookings', verifyToken, isAdmin, adminController.getBookingStats);

module.exports = router;