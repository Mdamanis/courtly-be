const db = require('../config/db');

/**
 * 1. Menyimpan Ulasan Baru
 * Masalah utama sebelumnya: venue_id tidak terkirim dari body request
 */
exports.createReview = (req, res) => {
    const { booking_id, venue_id, rating, comment } = req.body;
    
    // User ID didapat dari decoded token (req.user.id)
    const user_id = req.user ? req.user.id : null;

    // --- LOG UNTUK DEBUGGING ---
    console.log("=== SISTEM ULASAN ===");
    console.log("Data Masuk:", req.body);
    console.log("User ID:", user_id);

    // Validasi data wajib
    if (!booking_id || !venue_id || !rating || !user_id) {
        console.error("❌ Gagal: Data tidak lengkap!", { booking_id, venue_id, rating, user_id });
        return res.status(400).json({ 
            message: "Gagal mengirim ulasan. Data tidak lengkap (Venue ID wajib ada).",
            missing: {
                booking_id: !booking_id,
                venue_id: !venue_id,
                rating: !rating,
                user_id: !user_id
            }
        });
    }

    const query = `
        INSERT INTO reviews (booking_id, user_id, venue_id, rating, comment, created_at) 
        VALUES (?, ?, ?, ?, ?, NOW())
    `;

    db.query(query, [booking_id, user_id, venue_id, rating, comment], (err, result) => {
        if (err) {
            console.error("❌ SQL Error:", err.sqlMessage);
            return res.status(500).json({ 
                message: "Database Error: Gagal menyimpan ulasan.", 
                error: err.sqlMessage 
            });
        }
        
        console.log("✅ Ulasan berhasil disimpan dengan ID:", result.insertId);
        res.status(201).json({ 
            message: "Ulasan berhasil dikirim!", 
            reviewId: result.insertId 
        });
    });
};

/**
 * 2. Mengambil Semua Ulasan (Untuk Admin Reports)
 * Menggunakan LEFT JOIN agar data tetap muncul meskipun user/venue sudah dihapus
 */
exports.getAllReviews = (req, res) => {
    const query = `
        SELECT 
            r.id, 
            COALESCE(u.name, 'User Tidak Dikenal') as username, 
            COALESCE(v.name, 'Venue Tidak Ditemukan') as venue_name, 
            r.rating, 
            r.comment, 
            r.created_at
        FROM reviews r
        LEFT JOIN users u ON r.user_id = u.id
        LEFT JOIN venues v ON r.venue_id = v.id
        ORDER BY r.created_at DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.error("❌ SQL Error Admin:", err.sqlMessage);
            return res.status(500).json({ 
                message: "Gagal mengambil data ulasan untuk admin.", 
                error: err.sqlMessage 
            });
        }
        res.status(200).json(results);
    });
};

/**
 * 3. Mengambil Ulasan Per Venue
 */
exports.getReviewsByVenue = (req, res) => {
    const { venueId } = req.params;

    const query = `
        SELECT 
            u.name as username, 
            r.rating, 
            r.comment, 
            r.created_at
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.venue_id = ?
        ORDER BY r.created_at DESC
    `;

    db.query(query, [venueId], (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Gagal mengambil ulasan venue" });
        }
        res.status(200).json(results);
    });
};