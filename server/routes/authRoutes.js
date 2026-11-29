const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { sendPasswordResetEmail } = require('../config/mailer');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  student_id: u.student_id,
  contact_info: u.contact_info,
  role: u.role || 'user',
  is_blocked: Boolean(u.is_blocked),
  created_at: u.created_at,
});

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const studentId = (req.body.student_id || '').trim();
    const contactInfo = (req.body.contact_info || '').trim();
    const password = req.body.password || '';

    if (!name || !email || !studentId || !contactInfo || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    const domain = (process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase();
    if (domain && !email.endsWith('@' + domain)) {
      return res.status(400).json({ message: `Please use your university email (@${domain})` });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    let result;
    try {
      [result] = await pool.query(
        'INSERT INTO users (name, email, student_id, contact_info, password_hash) VALUES (?, ?, ?, ?, ?)',
        [name, email, studentId, contactInfo, passwordHash]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'Email or student ID is already registered' });
      }
      throw err;
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    res.status(201).json({ token: signToken(result.insertId), user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    if (user.is_blocked) {
      return res.status(403).json({ message: 'Your account has been suspended by an admin' });
    }

    res.json({ token: signToken(user.id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ message: 'User not found' });
    res.json({ user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const [rows] = await pool.query('SELECT id, email, is_blocked FROM users WHERE email = ?', [email]);
    const user = rows[0];
    if (!user) {
      return res.status(404).json({ message: 'No account found with that email address' });
    }
    if (user.is_blocked) {
      return res.status(403).json({ message: 'Your account has been suspended by an admin' });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query(
      'UPDATE users SET reset_token_hash = ?, reset_token_expires = ? WHERE id = ?',
      [codeHash, expiresAt, user.id]
    );

    await sendPasswordResetEmail(user.email, code);
    res.json({
      message: 'A 6-digit reset code has been sent to your email.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const code = (req.body.code || '').trim();
    const newPassword = req.body.newPassword || '';

    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const [rows] = await pool.query(
      `SELECT id, is_blocked, reset_token_hash, reset_token_expires
       FROM users WHERE email = ?`,
      [email]
    );
    const user = rows[0];

    if (
      !user ||
      user.is_blocked ||
      !user.reset_token_hash ||
      !user.reset_token_expires ||
      new Date(user.reset_token_expires) < new Date() ||
      user.reset_token_hash !== codeHash
    ) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      `UPDATE users
       SET password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL
       WHERE id = ?`,
      [passwordHash, user.id]
    );

    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/profile
router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const contactInfo = (req.body.contact_info || '').trim();

    if (!name || !contactInfo) {
      return res.status(400).json({ message: 'Name and contact info are required' });
    }

    await pool.query(
      'UPDATE users SET name = ?, contact_info = ? WHERE id = ?',
      [name, contactInfo, req.user.id]
    );

    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ message: 'User not found' });

    res.json({
      message: 'Profile updated successfully.',
      user: publicUser(rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;