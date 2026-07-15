const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

// GET /api/skills - full master list (used to populate skill picker on frontend)
router.get('/', async (req, res) => {
  try {
    const [skills] = await pool.query('SELECT skill_id, skill_name FROM skills ORDER BY skill_name');
    res.json({ success: true, skills });
  } catch (err) {
    console.error('Get skills error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching skills' });
  }
});

module.exports = router;
