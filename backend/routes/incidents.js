const express = require('express');
const Incident = require('../models/Incident');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/incidents
router.get('/', protect, async (req, res) => {
  try {
    const { type, severity, status, q } = req.query;
    const filter = {};
    if (type && type !== 'all') filter.type = type;
    if (severity && severity !== 'all') filter.severity = severity;
    if (status && status !== 'all') filter.status = status;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { location: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    const incidents = await Incident.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ incidents });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load incidents.' });
  }
});

// POST /api/incidents
router.post('/', protect, async (req, res) => {
  try {
    const { title, type, severity, location, description, peopleAffected, assignedTeam } = req.body;
    if (!title || !location || !description) {
      return res.status(400).json({ message: 'Title, location, and description are required.' });
    }

    const incident = await Incident.create({
      title,
      type: type || 'other',
      severity: severity || 'medium',
      status: 'reported',
      location,
      description,
      peopleAffected: Number(peopleAffected) || 0,
      assignedTeam: assignedTeam || 'Pending Assignment',
      reportedBy: req.user._id,
      reporterName: req.user.name,
    });

    res.status(201).json({ incident, message: 'Incident reported successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create incident.' });
  }
});

// PATCH /api/incidents/:id
router.patch('/:id', protect, async (req, res) => {
  try {
    const allowed = ['status', 'severity', 'assignedTeam', 'peopleAffected'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const incident = await Incident.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }
    res.json({ incident, message: 'Incident updated.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update incident.' });
  }
});

// DELETE /api/incidents/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found.' });
    }
    res.json({ message: 'Incident deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete incident.' });
  }
});

module.exports = router;
