const db = require('../config/db');

exports.getMitraStats = async (req, res) => {
    try {
        const userId = req.user.id; 

        // 1. Cari ID Venue milik mitra (GANTI owner_id JADI user_id)
        const [venues] = await db.query('SELECT id FROM venues WHERE user_id = ?', [userId]);
        
        if (venues.length === 0) {
            return res.json({ totalFields: 0, totalBookings: 0, totalRevenue: 0 });
        }

        const venueId = venues[0].id;

        // 2. Hitung statistik (Pastikan relasi b.field_id = f.id benar)
        const [fields] = await db.query('SELECT COUNT(*) as total FROM fields WHERE venue_id = ?', [venueId]);
        
        const [bookings] = await db.query(`
            SELECT COUNT(*) as total FROM bookings b 
            JOIN fields f ON b.field_id = f.id 
            WHERE f.venue_id = ?`, [venueId]);

        const [revenue] = await db.query(`
            SELECT SUM(total_price) as total FROM bookings b 
            JOIN fields f ON b.field_id = f.id 
            WHERE f.venue_id = ? AND b.status = 'confirmed'`, [venueId]);

        res.json({
            totalFields: fields[0].total || 0,
            totalBookings: bookings[0].total || 0,
            totalRevenue: revenue[0].total || 0
        });
    } catch (error) {
        console.error("Error Mitra Stats:", error);
        res.status(500).json({ message: "Gagal memuat data dashboard" });
    }
};

exports.getMitraBookings = async (req, res) => {
    try {
        const userId = req.user.id;
        const [rows] = await db.query(`
            SELECT b.*, u.name as customer_name, f.name as field_name 
            FROM bookings b 
            JOIN fields f ON b.field_id = f.id 
            JOIN venues v ON f.venue_id = v.id
            JOIN users u ON b.user_id = u.id
            WHERE v.user_id = ?
            ORDER BY b.created_at DESC
        `, [userId]);
        res.json(rows);
    } catch (error) {
        console.error("Error Mitra Bookings:", error);
        res.status(500).json({ message: "Gagal mengambil daftar pesanan" });
    }
};

exports.getMitraRevenue = async (req, res) => {
    try {
        const userId = req.user.id;
        const [rows] = await db.query(`
            SELECT SUM(total_price) as total, MONTHNAME(booking_date) as bulan 
            FROM bookings b
            JOIN fields f ON b.field_id = f.id
            JOIN venues v ON f.venue_id = v.id
            WHERE v.user_id = ? AND b.status = 'confirmed'
            GROUP BY MONTH(booking_date)
        `, [userId]);
        res.json(rows);
    } catch (error) {
        console.error("Error Mitra Revenue:", error);
        res.status(500).json({ message: "Gagal memuat data pendapatan" });
    }
};