const db = require('../config/db');

// Fungsi pembantu untuk memastikan format waktu HH:mm:ss
const formatTime = (timeStr) => {
    if (!timeStr) return null;
    const parts = timeStr.trim().split(':');
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}:00`;
};

// 1. Membuat Booking Baru (User)
exports.createBooking = async (req, res) => {
    const { field_id, booking_date, start_time, end_time, total_price } = req.body;
    const user_id = req.user.id;

    try {
        const cleanStart = formatTime(start_time);
        const cleanEnd = formatTime(end_time);

        const [existing] = await db.query(
            `SELECT id FROM bookings 
             WHERE field_id = ? 
             AND booking_date = ? 
             AND status NOT IN ('cancelled', 'rejected')
             AND (? < end_time AND ? > start_time)`,
            [field_id, booking_date, cleanStart, cleanEnd]
        );

        if (existing.length > 0) {
            return res.status(400).json({ message: "Jadwal sudah dipesan orang lain." });
        }

        const qr_code = `QR-${Date.now()}-${user_id}-${Math.floor(Math.random() * 1000)}`;
        const [result] = await db.query(
            `INSERT INTO bookings (user_id, field_id, booking_date, start_time, end_time, total_price, status, payment_status, qr_code) 
             VALUES (?, ?, ?, ?, ?, ?, 'pending', 'pending', ?)`,
            [user_id, field_id, booking_date, cleanStart, cleanEnd, total_price, qr_code]
        );

        res.status(201).json({ message: "Booking berhasil!", bookingId: result.insertId, qr_code });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 2. Upload Bukti Pembayaran
exports.uploadPaymentProof = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { payment_proof } = req.body;
        await db.query('UPDATE bookings SET payment_proof = ? WHERE id = ?', [payment_proof, bookingId]);
        res.json({ message: "Bukti pembayaran berhasil diupload" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 3. Revenue Mitra
exports.getMitraRevenue = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT DATE(booking_date) as date, COUNT(id) as total_bookings, SUM(total_price) as revenue 
             FROM bookings b 
             JOIN fields f ON b.field_id = f.id 
             JOIN venues v ON f.venue_id = v.id 
             WHERE v.user_id = ? AND b.status = 'confirmed' 
             GROUP BY DATE(booking_date)
             ORDER BY date DESC`, [req.user.id]
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 4. Riwayat Booking Lengkap (User) - FIXED: Menambahkan v.id sebagai venue_id
exports.getMyBookings = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, f.name as field_name, v.id as venue_id, v.name as venue_name, v.address as venue_address
             FROM bookings b 
             JOIN fields f ON b.field_id = f.id 
             JOIN venues v ON f.venue_id = v.id
             WHERE b.user_id = ? 
             ORDER BY b.created_at DESC`, [req.user.id]
        );
        res.json(rows);
    } catch (error) { 
        res.status(500).json({ error: error.message }); 
    }
};

exports.getMyHistory = exports.getMyBookings;

// 6. Detail Booking - FIXED: Menambahkan v.id sebagai venue_id
exports.getBookingDetail = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, f.name as field_name, v.id as venue_id, v.name as venue_name 
             FROM bookings b 
             JOIN fields f ON b.field_id = f.id 
             JOIN venues v ON f.venue_id = v.id 
             WHERE b.id = ?`, [req.params.bookingId]);
             
        if (rows.length === 0) return res.status(404).json({ message: "Tidak ditemukan" });
        res.json(rows[0]);
    } catch (error) { 
        res.status(500).json({ error: error.message }); 
    }
};

// 7. Booking untuk Mitra - FIXED: Menambahkan v.id sebagai venue_id
exports.getMitraBookings = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, f.name as field_name, v.id as venue_id, u.name as customer_name, u.phone as customer_phone 
             FROM bookings b
             JOIN fields f ON b.field_id = f.id 
             JOIN venues v ON f.venue_id = v.id 
             JOIN users u ON b.user_id = u.id
             WHERE v.user_id = ? 
             ORDER BY b.booking_date DESC, b.start_time DESC`, [req.user.id]
        );
        res.json(rows);
    } catch (error) { 
        res.status(500).json({ error: error.message }); 
    }
};

// 8. Update Status & Payment
exports.updateStatus = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { status, payment_status } = req.body;

        if (status) {
            await db.query('UPDATE bookings SET status = ? WHERE id = ?', [status, bookingId]);
        }
        
        if (payment_status) {
            await db.query('UPDATE bookings SET payment_status = ? WHERE id = ?', [payment_status, bookingId]);
        }

        res.json({ message: "Data pesanan berhasil diperbarui" });
    } catch (error) { 
        res.status(500).json({ error: error.message }); 
    }
};

// 9. Statistik untuk Dashboard Mitra
exports.getBookingStats = async (req, res) => {
    try {
        const query = `
            SELECT 
            (SELECT COUNT(*) FROM bookings b JOIN fields f ON b.field_id = f.id JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ?) as total_bookings,
            (SELECT IFNULL(SUM(total_price), 0) FROM bookings b JOIN fields f ON b.field_id = f.id JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ? AND b.status = 'confirmed') as total_revenue,
            (SELECT COUNT(*) FROM fields f JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ?) as total_fields
        `;
        const [rows] = await db.query(query, [req.user.id, req.user.id, req.user.id]);
        res.json(rows[0]);
    } catch (error) { 
        res.status(500).json({ error: error.message }); 
    }
};

// 10. Cek Slot Tersedia
exports.getAvailableSlots = async (req, res) => {
    try {
        const { fieldId, date } = req.query;
        if (!fieldId || !date) return res.status(400).json({ message: "fieldId dan date diperlukan" });

        const [rows] = await db.query(
            'SELECT start_time, end_time FROM bookings WHERE field_id = ? AND booking_date = ? AND status != "cancelled"', 
            [fieldId, date]
        );
        res.json({ bookings: rows });
    } catch (error) { 
        res.status(500).json({ error: error.message }); 
    }
};

module.exports = exports;