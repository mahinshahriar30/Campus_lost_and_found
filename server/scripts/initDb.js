// Usage: npm run db:init  - applies schema.sql to the database in .env
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
      .filter(Boolean);
    for (const stmt of statements) await pool.query(stmt);
    console.log(`Schema applied (${statements.length} statements).`);
    process.exit(0);
  } catch (err) {
    console.error('Failed to apply schema:', err.message);
    process.exit(1);
  }
})();
