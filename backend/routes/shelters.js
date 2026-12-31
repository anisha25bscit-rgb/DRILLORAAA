const express = require('express');
const Shelter = require('../models/Shelter');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/shelters
router.get('/', protect, async (req, res) => {
  try {
    const { type, status } = req.query;
    const filter = {};
    if (type && type !== 'all') filter.type = type;
    if (status && status !== 'all') filter.status = status;

    const shelters = await Shelter.find(filter).sort({ createdAt: -1 });
    res.json({ shelters });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load shelters.' });
  }
});

// POST /api/shelters
router.post('/', protect, async (req, res) => {
  try {
    const { name, type, address, capacity, occupancy, contactPhone, amenities } = req.body;
    if (!name || !address || !capacity) {
      return res.status(400).json({ message: 'Name, address, and capacity are required.' });
    }

    const parsedAmenities = Array.isArray(amenities)
      ? amenities
      : String(amenities || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const shelter = await Shelter.create({
      name,
      type: type || 'emergency_shelter',
      address,
      capacity: Number(capacity),
      occupancy: Math.max(0, Number(occupancy) || 0),
      contactPhone: contactPhone || '',
      amenities: parsedAmenities,
    });

    res.status(201).json({ shelter, message: 'Resource center added.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to add shelter.' });
  }
});

// PATCH /api/shelters/:id
router.patch('/:id', protect, async (req, res) => {
  try {
    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) {
      return res.status(404).json({ message: 'Shelter not found.' });
    }

    if (req.body.occupancy !== undefined) {
      shelter.occupancy = Math.max(0, Math.min(shelter.capacity, Number(req.body.occupancy) || 0));
    }
    if (req.body.status === 'closed') {
      shelter.status = 'closed';
    } else if (req.body.status === 'open') {
      shelter.status = 'open';
    }

    await shelter.save();
    res.json({ shelter, message: 'Shelter updated.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update shelter.' });
  }
});

module.exports = router;
