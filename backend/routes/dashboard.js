const express = require('express');
const Incident = require('../models/Incident');
const Shelter = require('../models/Shelter');
const Alert = require('../models/Alert');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const [incidents, shelters, alerts] = await Promise.all([
      Incident.find().sort({ createdAt: -1 }),
      Shelter.find(),
      Alert.find({ active: true }).sort({ createdAt: -1 }),
    ]);

    const activeIncidents = incidents.filter((i) => i.status !== 'resolved').length;
    const criticalIncidents = incidents.filter(
      (i) => i.status !== 'resolved' && i.severity === 'critical'
    ).length;
    const resolvedIncidents = incidents.filter((i) => i.status === 'resolved').length;
    const totalAffected = incidents.reduce((sum, i) => sum + (i.peopleAffected || 0), 0);

    const totalCapacity = shelters.reduce((sum, s) => sum + (s.capacity || 0), 0);
    const totalOccupancy = shelters.reduce((sum, s) => sum + (s.occupancy || 0), 0);
    const openShelters = shelters.filter((s) => s.status === 'open' || s.status === 'near_full').length;

    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
    const byType = {};
    for (const inc of incidents) {
      if (bySeverity[inc.severity] !== undefined) bySeverity[inc.severity]++;
      byType[inc.type] = (byType[inc.type] || 0) + 1;
    }

    res.json({
      stats: {
        totalIncidents: incidents.length,
        activeIncidents,
        criticalIncidents,
        resolvedIncidents,
        totalAffected,
        totalShelters: shelters.length,
        openShelters,
        totalCapacity,
        totalOccupancy,
        availableBeds: Math.max(0, totalCapacity - totalOccupancy),
        activeAlerts: alerts.length,
      },
      bySeverity,
      byType,
      recentIncidents: incidents.slice(0, 5),
      activeAlertList: alerts.slice(0, 3),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to compute dashboard stats.' });
  }
});

module.exports = router;
