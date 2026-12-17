const express = require('express');
const router = express.Router();
const db = require('../database');
const { analyzeProblem } = require('../aiService');

// GET /api/problems - List all problems with optional filters
router.get('/', async (req, res) => {
  try {
    const { category, status, search } = req.query;
    let sql = 'SELECT * FROM problems WHERE 1=1';
    const params = [];

    if (category && category !== 'All') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (status && status !== 'All') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (title LIKE ? OR description LIKE ? OR location_name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY ai_urgency_score DESC, upvotes DESC, created_at DESC';

    const problems = await db.query(sql, params);
    res.json({ success: true, count: problems.length, data: problems });
  } catch (err) {
    console.error('Error fetching problems:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/problems/:id - Single problem with solutions
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const problems = await db.query('SELECT * FROM problems WHERE id = ?', [id]);
    if (!problems || problems.length === 0) {
      return res.status(404).json({ success: false, error: 'Problem not found' });
    }

    const solutions = await db.query('SELECT * FROM solutions WHERE problem_id = ? ORDER BY created_at DESC', [id]);
    const impact = await db.query('SELECT * FROM impact_records WHERE problem_id = ?', [id]);

    res.json({
      success: true,
      data: {
        ...problems[0],
        solutions,
        impact: impact[0] || null
      }
    });
  } catch (err) {
    console.error('Error fetching problem details:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/problems - Citizen submits a new problem
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      location_name,
      latitude,
      longitude,
      citizen_name,
      citizen_contact,
      urgency
    } = req.body;

    if (!title || !description || !location_name) {
      return res.status(400).json({ success: false, error: 'Title, description, and location are required' });
    }

    // Run AI Categorization & Urgency Analysis
    const aiResult = analyzeProblem(title, description, category);

    const calculatedCategory = aiResult.category;
    const calculatedUrgency = urgency || (aiResult.urgencyScore >= 80 ? 'Critical' : aiResult.urgencyScore >= 60 ? 'High' : 'Medium');

    const lat = latitude ? parseFloat(latitude) : 28.6139;
    const lng = longitude ? parseFloat(longitude) : 77.2090;

    const sql = `
      INSERT INTO problems (
        title, description, category, urgency, status, location_name,
        latitude, longitude, citizen_name, citizen_contact,
        ai_summary, ai_urgency_score, matched_solver_type, upvotes
      ) VALUES (?, ?, ?, ?, 'Reported', ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `;

    const result = await db.query(sql, [
      title,
      description,
      calculatedCategory,
      calculatedUrgency,
      location_name,
      lat,
      lng,
      citizen_name || 'Anonymous Citizen',
      citizen_contact || 'N/A',
      aiResult.aiSummary,
      aiResult.urgencyScore,
      aiResult.matchedSolverType
    ]);

    const createdId = result.insertId;

    res.status(201).json({
      success: true,
      message: 'Societal problem successfully reported and analyzed by AI',
      data: {
        id: createdId,
        title,
        category: calculatedCategory,
        urgency: calculatedUrgency,
        aiAnalysis: aiResult
      }
    });
  } catch (err) {
    console.error('Error creating problem:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/problems/:id/upvote - Upvote problem
router.post('/:id/upvote', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE problems SET upvotes = upvotes + 1 WHERE id = ?', [id]);
    const updated = await db.query('SELECT id, upvotes FROM problems WHERE id = ?', [id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) {
    console.error('Error upvoting:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/problems/:id/status - Update problem workflow status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['Reported', 'Analyzed', 'Matched', 'In Progress', 'Resolved'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    await db.query('UPDATE problems SET status = ? WHERE id = ?', [status, id]);
    res.json({ success: true, message: `Status updated to ${status}` });
  } catch (err) {
    console.error('Error updating status:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
