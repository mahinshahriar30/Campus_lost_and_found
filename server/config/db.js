const mysql = require('mysql2/promise');

const useSsl = String(process.env.DB_SSL).toLowerCase() === 'true';

let ssl;
if (useSsl) {
  ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  if (process.env.DB_SSL_CA) {
    ssl.ca = process.env.DB_SSL_CA.replace(/\\n/g, '\n');
  }
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl,
  waitForConnections: true,
  connectionLimit: 5, // free tiers allow few connections
  queueLimit: 0,
  dateStrings: true, // return DATE/TIMESTAMP as plain strings
});

module.exports = pool;
