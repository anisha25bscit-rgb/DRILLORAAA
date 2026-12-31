const express = require('express');
const Alert = require('../models/Alert');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/alerts
router.get('/', protect, async (req, res) => {
  try {
    const alerts = await Alert.find().sort({ active: -1, createdAt: -1 }).limit(50);
    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load alerts.' });
  }
});

// POST /api/alerts
router.post('/', protect, async (req, res) => {
  try {
    const { title, message, severity, area } = req.body;
    if (!title || !message || !area) {
      return res.status(400).json({ message: 'Title, message, and area are required.' });
    }

    const alert = await Alert.create({
      title,
      message,
      severity: severity || 'warning',
      area,
      active: true,
      issuedBy: req.user._id,
      issuerName: req.user.name,
    });

    res.status(201).json({ alert, message: 'Alert broadcast created.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create alert.' });
  }
});

// PATCH /api/alerts/:id/toggle
router.patch('/:id/toggle', protect, async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ message: 'Alert not found.' });
    }
    alert.active = !alert.active;
    await alert.save();
    res.json({ alert, message: alert.active ? 'Alert reactivated.' : 'Alert resolved.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to toggle alert.' });
  }
});

// DELETE /api/alerts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);
    if (!alert) {
      return res.status(404).json({ message: 'Alert not found.' });
    }
    res.json({ message: 'Alert deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete alert.' });
  }
});

module.exports = router;
