const mysql = require("mysql2/promise");
require("dotenv").config();

let pool;

if (process.env.MYSQL_PUBLIC_URL) {
  console.log("✅ Using MYSQL_PUBLIC_URL");
  pool = mysql.createPool(process.env.MYSQL_PUBLIC_URL);
} else {
  console.log("⚠️ MYSQL_PUBLIC_URL not found, using manual config");

  pool = mysql.createPool({
    host: process.env.MYSQLHOST,
    user: process.env.MYSQLUSER,
    password: process.env.MYSQLPASSWORD,
    database: process.env.MYSQLDATABASE,
    port: process.env.MYSQLPORT,
  });
}

// Test connection
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log("✅ MySQL connected successfully");
    conn.release();
  } catch (err) {
    console.error("❌ MySQL connection failed:", err.message);
  }
}
console.log("MYSQL_PUBLIC_URL:", process.env.MYSQL_PUBLIC_URL);
module.exports = { pool, testConnection };