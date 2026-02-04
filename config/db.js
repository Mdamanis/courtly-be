const mysql = require('mysql2');
require('dotenv').config();

// Membuat pool koneksi
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Mengubah pool menjadi promise agar bisa menggunakan async/await
const promisePool = pool.promise();

console.log("Terhubung ke database MySQL: cariarena");

module.exports = promisePool;