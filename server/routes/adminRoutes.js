const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth, requireAdmin);

// GET /api/admin/overview
router.get('/overview', async (req, res, next) => {
  try {
    const [[{ total_users }]] = await pool.query('SELECT COUNT(*) AS total_users FROM users');
    const [[{ blocked_users }]] = await pool.query('SELECT COUNT(*) AS blocked_users FROM users WHERE is_blocked = 1');
    const [[{ pending_items }]] = await pool.query("SELECT COUNT(*) AS pending_items FROM items WHERE approval_status = 'Pending'");
    const [[{ approved_items }]] = await pool.query("SELECT COUNT(*) AS approved_items FROM items WHERE approval_status = 'Approved'");
    const [[{ pending_claims }]] = await pool.query("SELECT COUNT(*) AS pending_claims FROM claims WHERE status = 'Pending'");

    res.json({
      stats: { total_users, blocked_users, pending_items, approved_items, pending_claims },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/items?approval=
router.get('/items', async (req, res, next) => {
  try {
    const { approval } = req.query;
    const where = [];
    const params = [];
    if (approval && ['Pending', 'Approved', 'Rejected'].includes(approval)) {
      where.push('i.approval_status = ?');
      params.push(approval);
    }

    const [rows] = await pool.query(
      `SELECT i.id, i.user_id, i.title, i.category, i.type, i.description, i.location,
              i.item_date, i.image_url, i.status, i.approval_status, i.created_at,
              u.name AS poster_name, u.email AS poster_email, u.student_id AS poster_student_id
       FROM items i
       JOIN users u ON u.id = i.user_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY FIELD(i.approval_status, 'Pending', 'Approved', 'Rejected'), i.created_at DESC, i.id DESC`,
      params
    );
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/items/:id/approval  { approval_status: 'Approved' | 'Rejected' | 'Pending' }
router.patch('/items/:id/approval', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { approval_status } = req.body;
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid item id' });
    if (!['Pending', 'Approved', 'Rejected'].includes(approval_status)) {
      return res.status(400).json({ message: 'Invalid approval status' });
    }

    const [result] = await pool.query(
      'UPDATE items SET approval_status = ? WHERE id = ?',
      [approval_status, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Item not found' });

    res.json({ message: `Post marked as ${approval_status}`, id, approval_status });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/items/:id/status  { status: 'Unclaimed' | 'Resolved' }
router.patch('/items/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid item id' });
    if (!['Unclaimed', 'Resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid item status' });
    }

    const [result] = await pool.query('UPDATE items SET status = ? WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Item not found' });

    res.json({ message: `Item marked as ${status}`, id, status });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/items/:id
router.delete('/items/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid item id' });

    const [result] = await pool.query('DELETE FROM items WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Item not found' });

    res.json({ message: 'Item deleted by admin' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/claims
router.get('/claims', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.item_id, c.claimant_id, c.message, c.status, c.created_at,
              i.title AS item_title, i.type AS item_type, i.status AS item_status,
              u.name AS claimant_name, u.student_id AS claimant_student_id, u.contact_info AS claimant_contact
       FROM claims c
       JOIN items i ON i.id = c.item_id
       JOIN users u ON u.id = c.claimant_id
       ORDER BY c.created_at DESC, c.id DESC`
    );
    res.json({ claims: rows });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/claims/:id
router.delete('/claims/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid claim id' });

    const [result] = await pool.query('DELETE FROM claims WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Claim not found' });

    res.json({ message: 'Claim deleted by admin' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, email, student_id, contact_info, role, is_blocked, created_at
       FROM users
       ORDER BY created_at DESC, id DESC`
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/block  { is_blocked: boolean }
router.patch('/users/:id/block', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const blocked = Boolean(req.body.is_blocked) ? 1 : 0;
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid user id' });
    if (id === req.user.id) {
      return res.status(400).json({ message: 'You cannot block your own admin account' });
    }

    const [result] = await pool.query('UPDATE users SET is_blocked = ? WHERE id = ?', [blocked, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });

    res.json({ message: blocked ? 'User blocked' : 'User unblocked', id, is_blocked: Boolean(blocked) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/role  { role: 'user' | 'admin' }
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { role } = req.body;
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Invalid user id' });
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: "Role must be 'user' or 'admin'" });
    }
    if (id === req.user.id && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin role' });
    }

    const [result] = await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found' });

    res.json({ message: `Role updated to ${role}`, id, role });
  } catch (err) {
    next(err);
  }
});

module.exports = router;