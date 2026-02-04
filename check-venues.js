const db = require('./config/db');
require('dotenv').config();

async function checkVenues() {
  try {
    const [result] = await db.query(`
      SELECT u.id, u.name, u.email, COUNT(v.id) as venue_count 
      FROM users u 
      LEFT JOIN venues v ON u.id = v.user_id 
      WHERE u.role = 'mitra' 
      GROUP BY u.id
    `);
    
    console.log('\n=== Mitra Users and Venue Status ===\n');
    result.forEach(row => {
      const status = row.venue_count > 0 ? '✅ Has venue' : '❌ No venue';
      console.log(`${row.name} (${row.email}): ${status}`);
    });
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

checkVenues();
