const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/stats - Platform Overview
router.get('/', async (req, res) => {
  try {
    const totalProblems = await db.query('SELECT COUNT(*) as count FROM problems');
    const resolvedProblems = await db.query("SELECT COUNT(*) as count FROM problems WHERE status = 'Resolved'");
    const inProgressProblems = await db.query("SELECT COUNT(*) as count FROM problems WHERE status = 'In Progress'");
    const totalSolutions = await db.query('SELECT COUNT(*) as count FROM solutions');
    const activeAlerts = await db.query('SELECT COUNT(*) as count FROM emergency_alerts WHERE is_active = 1');

    res.json({
      success: true,
      stats: {
        totalReported: totalProblems[0].count,
        inProgress: inProgressProblems[0].count,
        resolved: resolvedProblems[0].count,
        solutionsProposed: totalSolutions[0].count,
        activeAlerts: activeAlerts[0].count,
        partnerInstitutions: 14 // Universities + Industry Labs connected
      }
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/stats/db-status - Database connection inspector
router.get('/db-status', async (req, res) => {
  try {
    const status = db.getStatus();
    const problemSample = await db.query('SELECT id, title, category, status FROM problems LIMIT 3');
    res.json({
      success: true,
      status: {
        ...status,
        sampleRecords: problemSample,
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
