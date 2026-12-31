const express = require('express');
const SafetyTip = require('../models/SafetyTip');
const { protect } = require('../middleware/auth');

const router = express.Router();

const DEFAULT_FLOOD_TIPS = [
  { category: 'flood', phase: 'before', title: 'Build a 72-Hour Go-Bag', instruction: 'Pack clean drinking water, dry food, medicines, torch, spare batteries, and copies of important IDs in a waterproof pouch.', priority: 'essential' },
  { category: 'flood', phase: 'before', title: 'Elevate Valuables & Appliances', instruction: 'Move electrical appliances, documents, and essential supplies to upper shelves or a higher floor.', priority: 'recommended' },
  { category: 'flood', phase: 'during', title: 'Move to Higher Ground', instruction: 'Evacuate low-lying areas immediately when warnings are issued. Avoid basements and riverbanks.', priority: 'essential' },
  { category: 'flood', phase: 'during', title: 'Never Walk or Drive in Floodwater', instruction: 'Just 6 inches of moving water can knock you down, and 12 inches can sweep away a vehicle.', priority: 'essential' },
  { category: 'flood', phase: 'after', title: 'Boil Water Before Drinking', instruction: 'Floodwater often contaminates local supply lines. Use bottled or boiled water until authorities declare it safe.', priority: 'essential' },
  { category: 'flood', phase: 'after', title: 'Avoid Downed Power Lines', instruction: 'Stay clear of wet electrical panels, fallen cables, and stagnant pools. Have a licensed electrician inspect wiring.', priority: 'essential' },
];

// GET /api/safety-tips?category=flood
router.get('/', protect, async (req, res) => {
  try {
    const category = req.query.category || 'flood';
    let tips = await SafetyTip.find({ category }).sort({ createdAt: 1 });
    if (tips.length === 0 && category === 'flood') {
      tips = await SafetyTip.insertMany(DEFAULT_FLOOD_TIPS);
    }
    res.json({ tips });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load safety tips.' });
  }
});

// POST /api/safety-tips
router.post('/', protect, async (req, res) => {
  try {
    const { category, phase, title, instruction, priority } = req.body;
    if (!phase || !title || !instruction) {
      return res.status(400).json({ message: 'Phase, title, and instruction are required.' });
    }
    const tip = await SafetyTip.create({
      category: category || 'flood',
      phase,
      title,
      instruction,
      priority: priority || 'essential',
      createdBy: req.user._id,
    });
    res.status(201).json({ tip, message: 'Safety tip added.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to add safety tip.' });
  }
});

// DELETE /api/safety-tips/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const tip = await SafetyTip.findByIdAndDelete(req.params.id);
    if (!tip) return res.status(404).json({ message: 'Safety tip not found.' });
    res.json({ message: 'Safety tip deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete safety tip.' });
  }
});

module.exports = router;
