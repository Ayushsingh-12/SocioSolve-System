const express = require('express');
const router = express.Router();
const db = require('../database');

// POST /api/solutions - University / Industry submits proposal
router.post('/', async (req, res) => {
  try {
    const {
      problem_id,
      solver_name,
      solver_type,
      proposal_title,
      proposal_details,
      estimated_cost,
      estimated_timeline
    } = req.body;

    if (!problem_id || !solver_name || !proposal_title || !proposal_details) {
      return res.status(400).json({ success: false, error: 'Problem ID, solver name, proposal title, and details are required' });
    }

    const sql = `
      INSERT INTO solutions (
        problem_id, solver_name, solver_type, proposal_title,
        proposal_details, estimated_cost, estimated_timeline, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Proposed')
    `;

    const result = await db.query(sql, [
      problem_id,
      solver_name,
      solver_type || 'University / Academia',
      proposal_title,
      proposal_details,
      estimated_cost || 'Grant Funded / N/A',
      estimated_timeline || '2-4 Weeks'
    ]);

    // Automatically update problem status to 'Matched' or 'In Progress'
    await db.query("UPDATE problems SET status = 'Matched' WHERE id = ? AND status = 'Reported'", [problem_id]);

    res.status(201).json({
      success: true,
      message: 'Solution proposal submitted and linked to problem',
      solution_id: result.insertId
    });
  } catch (err) {
    console.error('Error submitting solution:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/solutions/problem/:id - Get solutions for a specific problem
router.get('/problem/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const solutions = await db.query('SELECT * FROM solutions WHERE problem_id = ? ORDER BY created_at DESC', [id]);
    res.json({ success: true, count: solutions.length, data: solutions });
  } catch (err) {
    console.error('Error fetching solutions:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/solutions/:id/accept - Accept solution and mark In Progress
router.post('/:id/accept', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("UPDATE solutions SET status = 'Accepted' WHERE id = ?", [id]);
    const sol = await db.query('SELECT problem_id FROM solutions WHERE id = ?', [id]);
    if (sol && sol.length > 0) {
      await db.query("UPDATE problems SET status = 'In Progress' WHERE id = ?", [sol[0].problem_id]);
    }
    res.json({ success: true, message: 'Solution accepted! Problem is now In Progress.' });
  } catch (err) {
    console.error('Error accepting solution:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
