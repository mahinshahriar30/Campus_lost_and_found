const jwt = require('jsonwebtoken');
const pool = require('../config/db');

function extractToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

async function fetchActiveUser(userId) {
  const [rows] = await pool.query(
    'SELECT id, role, is_blocked FROM users WHERE id = ?',
    [userId]
  );
  return rows[0] || null;
}

/** Requires a valid JWT and an active (unblocked) user. Sets req.user = { id, role }. */
async function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ message: 'Authentication required' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const dbUser = await fetchActiveUser(payload.id);
    if (!dbUser) {
      return res.status(401).json({ message: 'Account no longer exists' });
    }
    if (dbUser.is_blocked) {
      return res.status(403).json({ message: 'Your account has been suspended by an admin' });
    }
    req.user = { id: dbUser.id, role: dbUser.role };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/** Sets req.user when a valid unblocked JWT is present; otherwise continues anonymously. */
async function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const dbUser = await fetchActiveUser(payload.id);
      req.user = dbUser && !dbUser.is_blocked ? { id: dbUser.id, role: dbUser.role } : null;
    } catch (err) {
      req.user = null;
    }
  }
  next();
}

/** Requires req.user.role === 'admin'. Must be used after requireAuth. */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };