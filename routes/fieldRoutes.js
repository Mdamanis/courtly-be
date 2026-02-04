const express = require('express');
const router = express.Router();
const mysql = require('mysql2');
const { verifyToken } = require('../middleware/authMiddleware');

const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'cariarena',
  waitForConnections: true,
  connectionLimit: 10
}).promise();

// 1. USER: Ambil semua lapangan (Landing/Booking Page)
router.get('/all', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT f.*, v.name as venue_name 
      FROM fields f 
      LEFT JOIN venues v ON f.venue_id = v.id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. MITRA: Daftar Lapangan Milik Sendiri
router.get('/mitra/my-fields', verifyToken, async (req, res) => {
  try {
    const mitraId = req.user.id;
    const [rows] = await db.query(`
      SELECT f.* FROM fields f 
      JOIN venues v ON f.venue_id = v.id 
      WHERE v.user_id = ?
    `, [mitraId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. MITRA: Tambah Lapangan Baru (FIXED Berdasarkan Gambar Struktur Tabel)
router.post('/', verifyToken, async (req, res) => {
  const { name, type, price_per_hour, description, status } = req.body;
  const mitraId = req.user.id;

  try {
    // Ambil data alamat lengkap dari profil venue mitra
    const [venue] = await db.query(
      'SELECT id, city, province, address FROM venues WHERE user_id = ?', 
      [mitraId]
    );
    
    if (venue.length === 0) {
      return res.status(404).json({ message: "Gagal: Profil Venue belum ditemukan." });
    }

    // INSERT ke fields sesuai urutan kolom di gambar:
    // location (dari venue.address), city, province, type, description, status, price_per_hour
    const [result] = await db.query(
      `INSERT INTO fields 
      (venue_id, name, type, location, city, province, description, status, price_per_hour, is_available) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        venue[0].id, 
        name, 
        type, 
        venue[0].address, // dipetakan ke 'location'
        venue[0].city,
        venue[0].province,
        description || '', 
        status || 'available',
        price_per_hour,
        status === 'available' ? 1 : 0 // mengisi kolom is_available (boolean)
      ]
    );

    res.status(201).json({ message: "Lapangan berhasil ditambahkan", id: result.insertId });
  } catch (err) {
    console.error("Database Error:", err.message);
    res.status(500).json({ error: "Database Error: " + err.message });
  }
});

// 4. MITRA: Edit Lapangan
router.put('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { name, type, price_per_hour, description, status } = req.body;
  
  try {
    const [result] = await db.query(
      `UPDATE fields SET 
      name=?, type=?, price_per_hour=?, description=?, status=?, is_available=? 
      WHERE id=?`,
      [
        name, type, price_per_hour, description || '', status || 'available', 
        status === 'available' ? 1 : 0, 
        id
      ]
    );

    if (result.affectedRows === 0) return res.status(404).json({ message: "Lapangan tidak ditemukan" });
    res.json({ message: "Lapangan berhasil diupdate" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. MITRA: Hapus Lapangan
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM fields WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "Lapangan tidak ditemukan" });
    res.json({ message: "Lapangan berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. MITRA: Statistik Dashboard
router.get('/mitra/stats', verifyToken, async (req, res) => {
  try {
    const mitraId = req.user.id;
    const [stats] = await db.query(`
      SELECT 
        (SELECT COUNT(*) FROM fields f JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ?) as totalFields,
        (SELECT COUNT(*) FROM bookings b JOIN fields f ON b.field_id = f.id JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ?) as totalBookings,
        (SELECT IFNULL(SUM(total_price), 0) FROM bookings b JOIN fields f ON b.field_id = f.id JOIN venues v ON f.venue_id = v.id WHERE v.user_id = ? AND b.status = 'confirmed') as totalRevenue
    `, [mitraId, mitraId, mitraId]);
    res.json(stats[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;