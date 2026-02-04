const db = require('../config/db'); 
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Fungsi Register
exports.register = async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    // Menggunakan UUID() untuk ID unik
    await db.query(
      'INSERT INTO users (id, name, email, password, role, phone) VALUES (UUID(), ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, role || 'user', phone || null]
    );
    res.status(201).json({ message: "Registrasi berhasil" });
  } catch (error) {
    console.error("Register Error:", error.message);
    res.status(500).json({ message: "Email sudah terdaftar atau terjadi kesalahan server" });
  }
};

// Fungsi Login (Pastikan bagian ini terisi)
exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    console.log(`[LOGIN] Attempt for email: ${email}`);
    
    // 1. Cari user berdasarkan email
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    
    // Jika tidak ditemukan, langsung beri respon (jangan dibiarkan gantung)
    if (users.length === 0) {
      console.warn(`[LOGIN] User not found for email: ${email}`);
      return res.status(401).json({ message: "Email atau Password salah" });
    }

    const user = users[0];
    console.log(`[LOGIN] User found: ${user.id}, role: ${user.role}`);

    // 2. Cek Password menggunakan bcrypt
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.warn(`[LOGIN] Password mismatch for user: ${user.id}`);
      return res.status(401).json({ message: "Email atau Password salah" });
    }

    console.log(`[LOGIN] Password match for user: ${user.id}`);

    // 3. Buat Token JWT
    // Pastikan JWT_SECRET ada di file .env Anda
    const token = jwt.sign(
      { id: user.id, role: user.role }, 
      process.env.JWT_SECRET || 'fallback_secret_key', 
      { expiresIn: '1d' }
    );

    console.log(`[LOGIN] Token generated for user: ${user.id}, token length: ${token.length}`);

    // 4. Jika user adalah mitra, ambil data venue
    let venueData = {};
    if (user.role === 'mitra') {
      try {
        const [venues] = await db.query(
          'SELECT id, address, city, province FROM venues WHERE user_id = ? LIMIT 1',
          [user.id]
        );
        console.log(`[LOGIN] Found ${venues.length} venue(s) for mitra user: ${user.id}`);
        if (venues.length > 0) {
          venueData = {
            venueId: venues[0].id,
            venueName: venues[0].address || venues[0].city || 'Venue'
          };
          console.log(`[LOGIN] Venue data set:`, venueData);
        }
      } catch (venueError) {
        console.warn("[LOGIN] Failed to fetch venue data:", venueError.message);
      }
    }

    // 5. Kirim respons sukses
    console.log(`[LOGIN] Sending success response for user: ${user.id}`);
    res.status(200).json({
      message: "Login Berhasil",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        ...venueData
      }
    });

  } catch (error) {
    console.error("[LOGIN] Error during login:", error.message);
    // Jika terjadi error, kirim status 500 agar frontend berhenti loading
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const user_id = req.user.id;
    const [users] = await db.query(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?',
      [user_id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error("Get profile error:", error.message);
    res.status(500).json({ error: error.message });
  }
};

// Get mitra venue info
exports.getMitraVenue = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      console.error("getMitraVenue: No user in request");
      return res.status(401).json({ error: 'User tidak terautentikasi' });
    }

    const mitra_id = req.user.id;
    console.log(`getMitraVenue: Fetching venue for mitra_id=${mitra_id}`);
    
    const [venues] = await db.query(
      'SELECT id, address, city, province FROM venues WHERE user_id = ?',
      [mitra_id]
    );

    console.log(`getMitraVenue: Found ${venues.length} venue(s) for mitra_id=${mitra_id}`);

    if (venues.length === 0) {
      console.warn(`getMitraVenue: No venue found for mitra_id=${mitra_id}`);
      return res.status(404).json({ error: 'Venue tidak ditemukan untuk user ini' });
    }

    console.log(`getMitraVenue: Returning venue:`, venues[0]);
    res.json(venues[0]);
  } catch (error) {
    console.error("Get mitra venue error:", error.message, error.stack);
    res.status(500).json({ error: error.message });
  }
};

// Update mitra profile
exports.updateMitraProfile = async (req, res) => {
  try {
    const mitra_id = req.user.id;
    const { name, email, phone, address, city, province } = req.body;

    // Update user profile
    if (name || email || phone) {
      const updates = [];
      const values = [];
      if (name) { updates.push('name = ?'); values.push(name); }
      if (email) { updates.push('email = ?'); values.push(email); }
      if (phone) { updates.push('phone = ?'); values.push(phone); }
      values.push(mitra_id);

      if (updates.length > 0) {
        await db.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
      }
    }

    // Update venue info
    if (address || city || province) {
      const venueUpdates = [];
      const venueValues = [];
      if (address) { venueUpdates.push('address = ?'); venueValues.push(address); }
      if (city) { venueUpdates.push('city = ?'); venueValues.push(city); }
      if (province) { venueUpdates.push('province = ?'); venueValues.push(province); }
      venueValues.push(mitra_id);

      if (venueUpdates.length > 0) {
        await db.query(`UPDATE venues SET ${venueUpdates.join(', ')} WHERE user_id = ?`, venueValues);
      }
    }

    res.json({ message: 'Profil berhasil diperbarui' });
  } catch (error) {
    console.error("Update profile error:", error.message);
    res.status(500).json({ error: error.message });
  }
};