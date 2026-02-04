const express = require('express');
const router = express.Router();
const mysql = require('mysql2');
const { verifyToken } = require('../middleware/authMiddleware');

// Konfigurasi Database
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'cariarena'
}).promise();

// 1. Dashboard Stats: GET /api/mitra/stats
router.get('/stats', verifyToken, async (req, res) => {
    try {
        const mitraId = req.user.id;
        const [stats] = await db.query(`
            SELECT 
                (SELECT COUNT(*) FROM fields f JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ?) as total_fields,
                (SELECT COUNT(*) FROM bookings b JOIN fields f ON b.field_id = f.id JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ?) as total_bookings,
                (SELECT IFNULL(SUM(total_price), 0) FROM bookings b JOIN fields f ON b.field_id = f.id JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ? AND b.status = 'confirmed') as total_revenue
        `, [mitraId, mitraId, mitraId]);
        res.json(stats[0]);
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});

// 2. Daftar Pesanan: GET /api/mitra/booking
router.get('/booking', verifyToken, async (req, res) => {
    try {
        const mitraId = req.user.id;
        const [rows] = await db.query(`
            SELECT b.*, f.name as field_name, u.name as customer_name, u.phone as customer_phone
            FROM bookings b
            JOIN fields f ON b.field_id = f.id
            JOIN venues v ON f.venue_id = v.id
            JOIN users u ON b.user_id = u.id
            WHERE v.user_id = ?
            ORDER BY b.created_at DESC
        `, [mitraId]);
        res.json(rows);
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});

// 3. Grafik Pendapatan: GET /api/mitra/revenue
router.get('/revenue', verifyToken, async (req, res) => {
    try {
        const mitraId = req.user.id;
        const [rows] = await db.query(`
            SELECT DATE(b.created_at) as date, COUNT(b.id) as total_bookings, SUM(b.total_price) as total_revenue
            FROM bookings b
            JOIN fields f ON b.field_id = f.id
            JOIN venues v ON f.venue_id = v.id
            WHERE v.user_id = ? AND b.status = 'confirmed'
            GROUP BY DATE(b.created_at)
            ORDER BY date DESC
        `, [mitraId]);
        res.json(rows);
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});

// 4. Lapangan Terlaris: GET /api/mitra/top-courts
router.get('/top-courts', verifyToken, async (req, res) => {
    try {
        const mitraId = req.user.id;
        const [rows] = await db.query(`
            SELECT f.name as field_name, COUNT(b.id) as total_bookings
            FROM bookings b
            JOIN fields f ON b.field_id = f.id
            JOIN venues v ON f.venue_id = v.id
            WHERE v.user_id = ?
            GROUP BY f.id
            ORDER BY total_bookings DESC
            LIMIT 5
        `, [mitraId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Jadwal Lapangan: GET /api/mitra/schedule
router.get('/schedule', verifyToken, async (req, res) => {
    try {
        const { fieldId, date } = req.query;
        if (!fieldId || !date) {
            return res.status(400).json({ error: "fieldId and date are required" });
        }
        
        const [rows] = await db.query(`
            SELECT b.start_time, b.end_time, b.status, u.name as customer_name
            FROM bookings b
            JOIN users u ON b.user_id = u.id
            WHERE b.field_id = ? AND b.booking_date = ? AND b.status != 'cancelled'
        `, [fieldId, date]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;