const express = require('express');
const Drill = require('../models/Drill');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/drills
router.get('/', protect, async (req, res) => {
  try {
    const drills = await Drill.find().sort({ date: 1, createdAt: -1 });
    res.json({ drills });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load drills.' });
  }
});

// POST /api/drills
router.post('/', protect, async (req, res) => {
  try {
    const { title, type, date, time, location, participants, notes } = req.body;
    if (!title || !date || !location) {
      return res.status(400).json({ message: 'Title, date, and location are required.' });
    }
    const drill = await Drill.create({
      title: title.trim(),
      type: type || 'earthquake',
      date,
      time: time || '10:00',
      location: location.trim(),
      participants: Math.max(1, Number(participants) || 25),
      notes: (notes || '').trim(),
      status: 'scheduled',
      createdBy: req.user._id,
      organizerName: req.user.name,
    });
    res.status(201).json({ drill, message: 'Disaster drill scheduled.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to schedule drill.' });
  }
});

// PATCH /api/drills/:id
router.patch('/:id', protect, async (req, res) => {
  try {
    const allowed = ['status', 'participants', 'date', 'time', 'location', 'notes'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const drill = await Drill.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!drill) return res.status(404).json({ message: 'Drill not found.' });
    res.json({ drill, message: 'Drill updated.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update drill.' });
  }
});

// DELETE /api/drills/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const drill = await Drill.findByIdAndDelete(req.params.id);
    if (!drill) return res.status(404).json({ message: 'Drill not found.' });
    res.json({ message: 'Drill deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete drill.' });
  }
});

module.exports = router;
