const mysql = require('mysql2');

// Inisialisasi pool menggunakan promise
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'cariarena',
  waitForConnections: true,
  connectionLimit: 10
}).promise();

// --- 1. USER: Ambil semua lapangan (Landing Page) ---
exports.getFieldsForBooking = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT f.*, v.name as venue_name, v.city 
      FROM fields f 
      LEFT JOIN venues v ON f.venue_id = v.id
      WHERE f.status = 'available'
    `);
    res.json(rows);
  } catch (err) {
    console.error("Error getFieldsForBooking:", err.message);
    res.status(500).json({ message: "Gagal mengambil data", error: err.message });
  }
};

// --- 2. MITRA: Ambil lapangan milik sendiri ---
exports.getMitraFields = async (req, res) => {
  try {
    const mitraId = req.user.id;
    const [rows] = await db.query(`
      SELECT f.*, v.city FROM fields f 
      JOIN venues v ON f.venue_id = v.id 
      WHERE v.user_id = ?
    `, [mitraId]);
    res.json(rows);
  } catch (err) {
    console.error("Error getMitraFields:", err.message);
    res.status(500).json({ message: "Gagal mengambil data lapangan Anda", error: err.message });
  }
};

// --- 3. MITRA: Tambah Lapangan ---
exports.createField = async (req, res) => {
  // Ambil status juga dari body jika ada
  const { name, type, price_per_hour, description, status } = req.body;
  const mitraId = req.user.id;

  try {
    // Cari ID Venue berdasarkan mitra yang login
    const [venue] = await db.query('SELECT id FROM venues WHERE user_id = ?', [mitraId]);
    
    if (venue.length === 0) {
      return res.status(404).json({ message: "Gagal: Profil Venue Anda belum ditemukan." });
    }

    const sql = `
      INSERT INTO fields (venue_id, name, type, price_per_hour, description, status) 
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    // Berikan nilai default jika ada field yang dikirim kosong agar DB tidak menolak
    const values = [
      venue[0].id,
      name || "Lapangan Baru",
      type || "Futsal",
      price_per_hour || 0,
      description || "-",
      status || "available"
    ];

    await db.query(sql, values);
    res.status(201).json({ message: "Lapangan berhasil ditambahkan" });

  } catch (err) {
    console.error("Error createField:", err.message);
    res.status(500).json({ 
      message: "Gagal menyimpan data ke database", 
      error: err.message 
    });
  }
};

// --- 4. MITRA: Edit Lapangan ---
exports.updateField = async (req, res) => {
  const { id } = req.params;
  const { name, type, price_per_hour, description, status } = req.body;

  try {
    const sql = `
      UPDATE fields 
      SET name=?, type=?, price_per_hour=?, description=?, status=? 
      WHERE id=?
    `;
    
    const values = [
      name, 
      type, 
      price_per_hour, 
      description || "-", 
      status || 'available', 
      id
    ];

    const [result] = await db.query(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lapangan tidak ditemukan" });
    }

    res.json({ message: "Update berhasil" });
  } catch (err) {
    console.error("Error updateField:", err.message);
    res.status(500).json({ message: "Gagal memperbarui data", error: err.message });
  }
};

// --- 5. MITRA: Hapus Lapangan ---
exports.deleteField = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.query('DELETE FROM fields WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lapangan tidak ditemukan" });
    }

    res.json({ message: "Berhasil dihapus" });
  } catch (err) {
    console.error("Error deleteField:", err.message);
    res.status(500).json({ message: "Gagal menghapus data", error: err.message });
  }
};