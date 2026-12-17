const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/alerts - Get all active emergency alerts for GIS Map
router.get('/', async (req, res) => {
  try {
    const alerts = await db.query('SELECT * FROM emergency_alerts ORDER BY created_at DESC');
    res.json({ success: true, count: alerts.length, data: alerts });
  } catch (err) {
    console.error('Error fetching alerts:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/alerts/simulate - Simulate hazard event (Slide 6 reference: NDMA/IMD)
router.post('/simulate', async (req, res) => {
  try {
    const { title, severity, category, region, latitude, longitude, description } = req.body;

    const sql = `
      INSERT INTO emergency_alerts (title, severity, category, region, latitude, longitude, description, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `;

    const result = await db.query(sql, [
      title || 'Simulated Monsoon Flash Flood Alert',
      severity || 'Warning',
      category || 'Hazard Simulation',
      region || 'City Center Vulnerability Zone',
      latitude ? parseFloat(latitude) : 28.6200,
      longitude ? parseFloat(longitude) : 77.2100,
      description || 'Simulated event based on NDMA SACHET protocol to test early response pipelines.'
    ]);

    res.status(201).json({
      success: true,
      message: 'Hazard simulation broadcasted to GIS pipeline',
      alert_id: result.insertId
    });
  } catch (err) {
    console.error('Error simulating alert:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
