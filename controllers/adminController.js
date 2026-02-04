const db = require('../config/db');

// ============= DASHBOARD STATS =============
exports.getDashboardStats = async (req, res) => {
  try {
    const [[userCount]] = await db.query('SELECT COUNT(*) as total FROM users WHERE role = "user"');
    const [[mitraCount]] = await db.query('SELECT COUNT(*) as total FROM users WHERE role = "mitra"');
    const [[bookingCount]] = await db.query('SELECT COUNT(*) as total FROM bookings');
    const [[revenue]] = await db.query('SELECT SUM(total_price) as total FROM bookings WHERE status IN ("confirmed", "completed")');

    res.json({
      totalUsers: userCount?.total || 0,
      totalMitra: mitraCount?.total || 0,
      totalBookings: bookingCount?.total || 0,
      totalRevenue: parseFloat(revenue?.total) || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil statistik', error: error.message });
  }
};

// ============= USER MANAGEMENT =============
exports.getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const [users] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    res.json(users[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, email, phone, role } = req.body;
    await db.query('UPDATE users SET name=?, email=?, phone=?, role=? WHERE id=?', [name, email, phone, role, req.params.id]);
    res.json({ message: 'User updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ============= VENUE MANAGEMENT =============
exports.getAllVenues = async (req, res) => {
  try {
    // Menggunakan * untuk menghindari error nama kolom sementara
    const [venues] = await db.query(`
      SELECT 
        v.*, 
        u.name as owner_name
      FROM venues v
      LEFT JOIN users u ON v.user_id = u.id
      ORDER BY v.id DESC
    `);
    res.json(venues);
  } catch (error) {
    console.error('Error Venues:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.getVenueById = async (req, res) => {
  try {
    const [venues] = await db.query('SELECT * FROM venues WHERE id = ?', [req.params.id]);
    res.json(venues[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteVenue = async (req, res) => {
  try {
    await db.query('DELETE FROM venues WHERE id = ?', [req.params.id]);
    res.json({ message: 'Venue deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ============= BOOKING MANAGEMENT =============
exports.getAllBookings = async (req, res) => {
  try {
    // Query ini dibuat sangat simpel untuk menghindari error kolom
    const [bookings] = await db.query(`
      SELECT 
        b.*, 
        u.name as customer_name,
        f.name as field_name
      FROM bookings b
      LEFT JOIN users u ON b.user_id = u.id
      LEFT JOIN fields f ON b.field_id = f.id
      ORDER BY b.created_at DESC
    `);
    res.json(bookings);
  } catch (error) {
    console.error('Error Bookings:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    await db.query('UPDATE bookings SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    res.json({ message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ============= REPORTS =============
exports.getRevenueReport = async (req, res) => {
  try {
    const [report] = await db.query(`
      SELECT 
        DATE(booking_date) as date,
        SUM(total_price) as total_revenue
      FROM bookings 
      WHERE status IN ('confirmed', 'completed')
      GROUP BY DATE(booking_date)
      ORDER BY date DESC
    `);
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getBookingStats = async (req, res) => {
  try {
    const [[total]] = await db.query('SELECT COUNT(*) as total FROM bookings');
    res.json({ total: total?.total || 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};