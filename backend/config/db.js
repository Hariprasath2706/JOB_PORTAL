const mysql = require('mysql2/promise');
require('dotenv').config();

// Use Railway public URL (single connection string)
const pool = mysql.createPool(process.env.MYSQL_PUBLIC_URL);

// Test connection
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('✅ MySQL connected successfully');
    conn.release();
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
  }
}

module.exports = { pool, testConnection };