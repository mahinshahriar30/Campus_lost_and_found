const express = require('express');
const multer = require('multer');
const pool = require('../config/db');
const { uploadBuffer } = require('../config/cloudinary');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const TYPES = ['Lost', 'Found'];
const CATEGORIES = ['Electronics', 'Documents', 'Accessories', 'Books', 'Others'];
const STATUSES = ['Unclaimed', 'Resolved'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return cb(null, true);
    const err = new Error('Only JPG, PNG, WEBP or GIF images are allowed');
    err.status = 400;
    cb(err);
  },
});

const LIST_SELECT = `
  SELECT i.id, i.user_id, i.title, i.category, i.type, i.description, i.location,
         i.item_date, i.image_url, i.status, i.approval_status, i.created_at,
         u.name AS poster_name, u.student_id AS poster_student_id
  FROM items i
  JOIN users u ON u.id = i.user_id`;

// GET /api/items?type=&category=&status=&search=  (public board: Approved posts only)
router.get('/', async (req, res, next) => {
  try {
    const { type, category, status, search } = req.query;
    const where = ["i.approval_status = 'Approved'"];
    const params = [];

    if (type && TYPES.includes(type)) {
      where.push('i.type = ?');
      params.push(type);
    }
    if (category && CATEGORIES.includes(category)) {
      where.push('i.category = ?');
      params.push(category);
    }
    if (status && STATUSES.includes(status)) {
      where.push('i.status = ?');
      params.push(status);
    }
    if (search && String(search).trim()) {
      const like = `%${String(search).trim()}%`;
      where.push('(i.title LIKE ? OR i.description LIKE ? OR i.location LIKE ?)');
      params.push(like, like, like);
    }

    const sql = `${LIST_SELECT} WHERE ${where.join(' AND ')}
                 ORDER BY i.created_at DESC, i.id DESC LIMIT 200`;
    const [rows] = await pool.query(sql, params);
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/mine  (items posted by the logged-in user, including moderation status)
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `${LIST_SELECT} WHERE i.user_id = ? ORDER BY i.created_at DESC, i.id DESC`,
      [req.user.id]
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid item id' });

    const [rows] = await pool.query(
      `SELECT i.id, i.user_id, i.title, i.category, i.type, i.description, i.location,
              i.item_date, i.image_url, i.status, i.approval_status, i.created_at,
              u.name AS poster_name, u.student_id AS poster_student_id, u.contact_info AS poster_contact
       FROM items i JOIN users u ON u.id = i.user_id WHERE i.id = ?`,
      [id]
    );
    const item = rows[0];
    if (!item) return res.status(404).json({ message: 'Item not found' });

    const loggedIn = Boolean(req.user);
    const isOwner = loggedIn && req.user.id === item.user_id;
    const isAdmin = loggedIn && req.user.role === 'admin';

    if (item.approval_status !== 'Approved' && !isOwner && !isAdmin) {
      return res.status(404).json({ message: 'Item not found' });
    }

    item.is_owner = isOwner;
    if (!loggedIn) {
      item.poster_contact = null;
      item.contact_login_required = true;
    } else {
      item.contact_login_required = false;
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

// POST /api/items  (multipart/form-data, optional "image")
router.post('/', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    const title = (req.body.title || '').trim();
    const category = req.body.category || 'Others';
    const type = req.body.type;
    const description = (req.body.description || '').trim();
    const location = (req.body.location || '').trim();
    const date = (req.body.date || '').trim();

    if (!title || !type || !description || !location || !date) {
      return res.status(400).json({ message: 'Title, type, description, location and date are required' });
    }
    if (!TYPES.includes(type)) return res.status(400).json({ message: 'Type must be Lost or Found' });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Invalid category' });
    if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date))) {
      return res.status(400).json({ message: 'Date must be in YYYY-MM-DD format' });
    }

    let imageUrl = null;
    if (req.file) imageUrl = await uploadBuffer(req.file.buffer);

    const approvalStatus = req.user.role === 'admin' ? 'Approved' : 'Pending';

    const [result] = await pool.query(
      `INSERT INTO items (user_id, title, category, type, description, location, item_date, image_url, approval_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, category, type, description, location, date, imageUrl, approvalStatus]
    );
    const [rows] = await pool.query(`${LIST_SELECT} WHERE i.id = ?`, [result.insertId]);
    res.status(201).json({ item: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/items/:id/resolve
router.patch('/:id/resolve', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid item id' });

    const [rows] = await pool.query('SELECT user_id FROM items WHERE id = ?', [id]);
    if (!rows[0]) return res.status(404).json({ message: 'Item not found' });
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the owner or an admin can resolve this item' });
    }
    await pool.query("UPDATE items SET status = 'Resolved' WHERE id = ?", [id]);
    const [updated] = await pool.query(`${LIST_SELECT} WHERE i.id = ?`, [id]);
    res.json({ item: updated[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/items/:id
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid item id' });

    const [rows] = await pool.query('SELECT user_id FROM items WHERE id = ?', [id]);
    if (!rows[0]) return res.status(404).json({ message: 'Item not found' });
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the owner or an admin can delete this item' });
    }
    await pool.query('DELETE FROM items WHERE id = ?', [id]);
    res.json({ message: 'Item deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;