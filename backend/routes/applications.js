const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authenticate } = require('../middleware/auth');

// POST /api/applications/:jobId - apply to a job
router.post('/:jobId', authenticate, async (req, res) => {
  try {
    const { jobId } = req.params;
    const [existing] = await pool.query(
      'SELECT application_id FROM applications WHERE user_id = ? AND job_id = ?',
      [req.user.userId, jobId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'You already applied to this job' });
    }

    await pool.query(
      'INSERT INTO applications (user_id, job_id) VALUES (?, ?)',
      [req.user.userId, jobId]
    );
    res.status(201).json({ success: true, message: 'Application submitted' });
  } catch (err) {
    console.error('Apply error:', err);
    res.status(500).json({ success: false, message: 'Server error submitting application' });
  }
});

// GET /api/applications/me - list current user's applications
router.get('/me', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.application_id, a.status, a.applied_at,
              j.job_id, j.title, c.company_name
       FROM applications a
       JOIN jobs j ON j.job_id = a.job_id
       JOIN companies c ON c.company_id = j.company_id
       WHERE a.user_id = ?
       ORDER BY a.applied_at DESC`,
      [req.user.userId]
    );
    res.json({ success: true, applications: rows });
  } catch (err) {
    console.error('List applications error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching applications' });
  }
});

// POST /api/applications/save/:jobId - bookmark a job
router.post('/save/:jobId', authenticate, async (req, res) => {
  try {
    await pool.query(
      `INSERT IGNORE INTO saved_jobs (user_id, job_id) VALUES (?, ?)`,
      [req.user.userId, req.params.jobId]
    );
    res.json({ success: true, message: 'Job saved' });
  } catch (err) {
    console.error('Save job error:', err);
    res.status(500).json({ success: false, message: 'Server error saving job' });
  }
});

// DELETE /api/applications/save/:jobId - remove bookmark
router.delete('/save/:jobId', authenticate, async (req, res) => {
  try {
    await pool.query('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?', [req.user.userId, req.params.jobId]);
    res.json({ success: true, message: 'Job removed from saved list' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error removing saved job' });
  }
});

// GET /api/applications/saved - list saved jobs
router.get('/saved', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT j.job_id, j.title, j.location, j.job_type, c.company_name, sj.saved_at
       FROM saved_jobs sj
       JOIN jobs j ON j.job_id = sj.job_id
       JOIN companies c ON c.company_id = j.company_id
       WHERE sj.user_id = ?
       ORDER BY sj.saved_at DESC`,
      [req.user.userId]
    );
    res.json({ success: true, saved_jobs: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error fetching saved jobs' });
  }
});

module.exports = router;
