const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { verifyToken } = require('../middleware/authMiddleware');

/**
 * PREFIX ROUTE: /api/bookings
 */

// --- ROUTE USER (PELANGGAN) ---

// Membuat pesanan baru
router.post('/add', verifyToken, bookingController.createBooking);

// Mengambil riwayat untuk halaman MyBookingsPage.tsx (Mencegah 404)
router.get('/my-bookings', verifyToken, bookingController.getMyBookings);

// Alias riwayat jika masih digunakan di komponen lain
router.get('/my-history', verifyToken, bookingController.getMyHistory);

// Cek slot yang tersedia (Public/User)
router.get('/available-slots', bookingController.getAvailableSlots);

// Detail pesanan spesifik
router.get('/detail/:bookingId', verifyToken, bookingController.getBookingDetail);

// Upload bukti transfer
router.post('/upload-proof/:bookingId', verifyToken, bookingController.uploadPaymentProof);


// --- ROUTE MITRA (PENGELOLA) ---

// Menampilkan semua pesanan yang masuk ke venue milik mitra
router.get('/mitra', verifyToken, bookingController.getMitraBookings);

// Statistik pendapatan untuk grafik
router.get('/revenue', verifyToken, bookingController.getMitraRevenue);

// Statistik ringkasan (Total Booking, Total Revenue)
router.get('/stats', verifyToken, bookingController.getBookingStats);

/**
 * AKSI MITRA (Update Status & Pembayaran)
 * Menangani request dari handleAction di Bookings.tsx
 */

// Menangani: PUT /api/bookings/status/:bookingId (Konfirmasi/Batal Pesanan)
router.put('/status/:bookingId', verifyToken, bookingController.updateStatus);

// Menangani: PUT /api/bookings/payment/:bookingId (Konfirmasi Pembayaran Lunas)
router.put('/payment/:bookingId', verifyToken, bookingController.updateStatus);

module.exports = router;