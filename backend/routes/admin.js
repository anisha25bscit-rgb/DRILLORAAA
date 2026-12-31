const express = require('express');
const User = require('../models/User');
const Incident = require('../models/Incident');
const Drill = require('../models/Drill');
const Alert = require('../models/Alert');
const Shelter = require('../models/Shelter');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/overview
router.get('/overview', protect, async (req, res) => {
  try {
    const [users, incidentCount, drillCount, alertCount, shelterCount] = await Promise.all([
      User.find().select('-password').sort({ createdAt: -1 }).limit(100),
      Incident.countDocuments(),
      Drill.countDocuments(),
      Alert.countDocuments(),
      Shelter.countDocuments(),
    ]);

    res.json({
      counts: {
        users: users.length,
        incidents: incidentCount,
        drills: drillCount,
        alerts: alertCount,
        shelters: shelterCount,
      },
      users,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load admin overview.' });
  }
});

// PATCH /api/admin/users/:id/role
router.patch('/users/:id/role', protect, async (req, res) => {
  try {
    const allowed = ['citizen', 'responder', 'coordinator'];
    if (!allowed.includes(req.body.role)) {
      return res.status(400).json({ message: 'Invalid role.' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user, message: 'User role updated.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update role.' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', protect, async (req, res) => {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      return res.status(400).json({ message: 'You cannot delete your own active account.' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete user.' });
  }
});

module.exports = router;
