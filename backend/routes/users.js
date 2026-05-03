// ============================================================
// routes/users.js - User Management (Admin)
// ============================================================

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// ─── GET all users (admin) ─────────────────────────────────────
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { role } = req.query;
    const query = {};
    if (role) query.role = role;
    const users = await User.find(query).sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
});

// ─── GET user stats (admin) ───────────────────────────────────
router.get('/stats', authenticate, authorize('admin'), async (req, res) => {
  try {
    const [totalPatients, totalDoctors, activeUsers] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      User.countDocuments({ role: 'doctor' }),
      User.countDocuments({ isActive: true })
    ]);
    res.json({ success: true, stats: { totalPatients, totalDoctors, activeUsers } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
});

// ─── PUT toggle user status (admin) ──────────────────────────
router.put('/:id/toggle', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}.`, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to toggle user status.' });
  }
});

module.exports = router;
