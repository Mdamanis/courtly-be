const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const fieldRoutes = require('./routes/fieldRoutes'); 
const adminRoutes = require('./routes/adminRoutes');
const mitraRoutes = require('./routes/mitraRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

app.use(express.json());

// --- API ROUTES ---
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bookings', bookingRoutes);

// Pastikan ini '/api/fields' (pake S) agar cocok dengan Frontend
app.use('/api/fields', fieldRoutes); 

app.use('/api/mitra', mitraRoutes);

app.use('/api/reviews', reviewRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});