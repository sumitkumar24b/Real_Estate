const mysql = require('mysql2/promise');

if (!process.env.DATABASE_URL && (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME)) {
  console.error("FATAL ERROR: Database configuration missing. Set DATABASE_URL or individual DB_* variables.");
  process.exit(1);
}

const dbConfig = process.env.DATABASE_URL || {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
};

const pool = mysql.createPool(dbConfig);

module.exports = pool;
