require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const incidentRoutes = require('./routes/incidents');
const shelterRoutes = require('./routes/shelters');
const alertRoutes = require('./routes/alerts');
const dashboardRoutes = require('./routes/dashboard');
const safetyTipRoutes = require('./routes/safetyTips');
const drillRoutes = require('./routes/drills');
const adminRoutes = require('./routes/admin');
const quizRoutes = require('./routes/quiz');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/drillora';

app.use(cors());
app.use(express.json());

// API health check
app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    app: 'Drillora API',
    database: states[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/shelters', shelterRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/safety-tips', safetyTipRoutes);
app.use('/api/drills', drillRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/quiz', quizRoutes);

// Serve static frontend
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ message: 'API endpoint not found.' });
  }
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error.' });
});

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`MongoDB connected: ${MONGO_URI}`);
  } catch (err) {
    console.warn(`MongoDB connection warning: ${err.message}`);
    console.warn('Server will start, but database routes require a running MongoDB instance.');
  }

  app.listen(PORT, () => {
    console.log(`Drillora server running at http://localhost:${PORT}`);
  });
}

startServer();
