const express = require('express');
const router = express.Router();
const courtController = require('../controllers/courtController');
const { authenticateToken, checkMitraRole } = require('../middleware/authMiddleware');

// Mitra routes - Create and manage their own courts
router.post('/create', authenticateToken, checkMitraRole, courtController.createCourt);
router.get('/my-courts', authenticateToken, checkMitraRole, courtController.getMyMitraCourts);
router.get('/my-courts/:courtId', authenticateToken, checkMitraRole, courtController.getCourtDetail);
router.put('/update/:courtId', authenticateToken, checkMitraRole, courtController.updateCourt);
router.delete('/delete/:courtId', authenticateToken, checkMitraRole, courtController.deleteCourt);

// Public routes - Get courts for booking
router.get('/public/:venueId', courtController.getCourtsByVenue);
router.get('/public/availability/:courtId', courtController.getCourtAvailability);

module.exports = router;
