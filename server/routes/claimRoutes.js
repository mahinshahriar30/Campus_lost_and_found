const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/claims/my-items  - incoming claims on items I posted
router.get('/my-items', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.item_id, c.message, c.status, c.created_at,
              i.title AS item_title, i.type AS item_type, i.status AS item_status,
              u.name AS claimant_name, u.student_id AS claimant_student_id,
              u.contact_info AS claimant_contact
       FROM claims c
       JOIN items i ON i.id = c.item_id
       JOIN users u ON u.id = c.claimant_id
       WHERE i.user_id = ?
       ORDER BY c.created_at DESC, c.id DESC`,
      [req.user.id]
    );
    res.json({ claims: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/claims/:itemId  - submit a claim with proof of ownership
router.post('/:itemId', requireAuth, async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);
    const message = (req.body.message || '').trim();
    if (!Number.isInteger(itemId) || itemId < 1) return res.status(400).json({ message: 'Invalid item id' });
    if (message.length < 10) {
      return res.status(400).json({ message: 'Please describe your proof of ownership (at least 10 characters)' });
    }

    const [items] = await pool.query(
      'SELECT user_id, status, approval_status FROM items WHERE id = ?',
      [itemId]
    );
    const item = items[0];
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (item.approval_status !== 'Approved') {
      return res.status(400).json({ message: 'This item is not available for claims' });
    }
    if (item.user_id === req.user.id) {
      return res.status(403).json({ message: 'You cannot claim your own post' });
    }
    if (item.status === 'Resolved') {
      return res.status(400).json({ message: 'This item is already resolved' });
    }

    try {
      const [result] = await pool.query(
        'INSERT INTO claims (item_id, claimant_id, message) VALUES (?, ?, ?)',
        [itemId, req.user.id, message]
      );
      const [rows] = await pool.query('SELECT * FROM claims WHERE id = ?', [result.insertId]);
      res.status(201).json({ claim: rows[0] });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'You have already submitted a claim for this item' });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// PATCH /api/claims/:claimId/status  - owner or admin approves or rejects
router.patch('/:claimId/status', requireAuth, async (req, res, next) => {
  const claimId = Number(req.params.claimId);
  const { status } = req.body;
  if (!Number.isInteger(claimId) || claimId < 1) return res.status(400).json({ message: 'Invalid claim id' });
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: "Status must be 'Approved' or 'Rejected'" });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT c.id, c.item_id, c.status, i.user_id AS owner_id
       FROM claims c JOIN items i ON i.id = c.item_id
       WHERE c.id = ? FOR UPDATE`,
      [claimId]
    );
    const claim = rows[0];
    if (!claim) {
      await conn.rollback();
      return res.status(404).json({ message: 'Claim not found' });
    }
    if (claim.owner_id !== req.user.id && req.user.role !== 'admin') {
      await conn.rollback();
      return res.status(403).json({ message: 'Only the item owner or an admin can review this claim' });
    }
    if (claim.status !== 'Pending') {
      await conn.rollback();
      return res.status(400).json({ message: `This claim was already ${claim.status.toLowerCase()}` });
    }

    await conn.query('UPDATE claims SET status = ? WHERE id = ?', [status, claimId]);
    if (status === 'Approved') {
      await conn.query("UPDATE items SET status = 'Resolved' WHERE id = ?", [claim.item_id]);
      await conn.query(
        "UPDATE claims SET status = 'Rejected' WHERE item_id = ? AND id <> ? AND status = 'Pending'",
        [claim.item_id, claimId]
      );
    }

    await conn.commit();
    res.json({ message: `Claim ${status.toLowerCase()}`, claim_id: claimId, status });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;