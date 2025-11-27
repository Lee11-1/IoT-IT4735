const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost', 
  database: process.env.DB_NAME || 'test',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

pool.on('connect', () => {
  console.log('-> Đã kết nối thành công tới PostgreSQL');
});

pool.on('error', (err) => {
  console.error('-> Lỗi kết nối Database:', err);
});

module.exports = pool;