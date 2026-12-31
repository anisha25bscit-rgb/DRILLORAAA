const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'drillora_dev_secret_key_change_in_production', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  location: user.location,
  preferredLanguage: user.preferredLanguage || 'en',
  createdAt: user.createdAt,
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, location } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const allowedRoles = ['citizen', 'responder', 'coordinator'];
    const safeRole = allowedRoles.includes(role) ? role : 'citizen';

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: safeRole,
      phone: (phone || '').trim(),
      location: (location || '').trim(),
    });

    const token = signToken(user._id);
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    res.json({
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Login failed.' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// PATCH /api/auth/language
router.patch('/language', protect, async (req, res) => {
  try {
    const lang = req.body.language === 'ta' ? 'ta' : 'en';
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { preferredLanguage: lang },
      { new: true }
    ).select('-password');
    res.json({ user: sanitizeUser(user), message: lang === 'ta' ? 'மொழி தமிழ் ஆக மாற்றப்பட்டது.' : 'Language updated to English.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update language.' });
  }
});

module.exports = router;
