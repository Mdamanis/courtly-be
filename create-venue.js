const db = require('./config/db');
require('dotenv').config();

async function createVenuesForAllMitra() {
  try {
    // Get all mitra users who don't have a venue
    const [mitraUsers] = await db.query(`
      SELECT u.id, u.name, u.email 
      FROM users u 
      LEFT JOIN venues v ON u.id = v.user_id 
      WHERE u.role = 'mitra' AND v.id IS NULL
    `);
    
    if (mitraUsers.length === 0) {
      console.log('✅ All mitra users have venues!');
      process.exit(0);
    }
    
    console.log(`\n📝 Creating venues for ${mitraUsers.length} mitra users:\n`);
    
    let created = 0;
    for (const user of mitraUsers) {
      try {
        await db.query(
          'INSERT INTO venues (id, user_id, address, city, province, created_at) VALUES (UUID(), ?, ?, ?, ?, NOW())',
          [user.id, 'GOR Sidoarjo Sport Center', 'Sidoarjo', 'East Java']
        );
        console.log(`✅ ${user.name} (${user.email})`);
        created++;
      } catch (err) {
        console.log(`❌ ${user.name} (${user.email}) - Error: ${err.message}`);
      }
    }
    
    console.log(`\n✅ Successfully created ${created} venue(s)!`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

createVenuesForAllMitra();
