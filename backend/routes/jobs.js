const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authenticate, optionalAuthenticate, authorizeRoles } = require('../middleware/auth');

// Helper: attach skills array to each job row
async function attachSkills(jobs) {
  if (jobs.length === 0) return jobs;
  const jobIds = jobs.map(j => j.job_id);
  const [skillRows] = await pool.query(
    `SELECT js.job_id, js.skill_id, js.importance, s.skill_name
     FROM job_skills js JOIN skills s ON s.skill_id = js.skill_id
     WHERE js.job_id IN (?)`,
    [jobIds]
  );
  const byJob = {};
  skillRows.forEach(r => {
    byJob[r.job_id] = byJob[r.job_id] || [];
    byJob[r.job_id].push({ skill_id: r.skill_id, skill_name: r.skill_name, importance: r.importance });
  });
  return jobs.map(j => ({ ...j, skills: byJob[j.job_id] || [] }));
}

// GET /api/jobs - list/search/filter jobs (public)
// query params: search, location, job_type, experience_level, category_id, page, limit
router.get('/', optionalAuthenticate, async (req, res) => {
  try {
    const { search, location, job_type, experience_level, category_id, page = 1, limit = 20 } = req.query;

    const conditions = [`j.status = 'open'`];
    const params = [];

    if (search) {
      conditions.push(`(j.title LIKE ? OR j.description LIKE ?)`);
      params.push(`%${search}%`, `%${search}%`);
    }
    if (location) {
      conditions.push(`j.location LIKE ?`);
      params.push(`%${location}%`);
    }
    if (job_type) {
      conditions.push(`j.job_type = ?`);
      params.push(job_type);
    }
    if (experience_level) {
      conditions.push(`j.experience_level = ?`);
      params.push(experience_level);
    }
    if (category_id) {
      conditions.push(`j.category_id = ?`);
      params.push(category_id);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Number(page) - 1) * Number(limit);

    const [jobs] = await pool.query(
      `SELECT j.job_id, j.title, j.description, j.location, j.job_type, j.experience_level,
              j.salary_min, j.salary_max, j.created_at,
              c.company_id, c.company_name, c.logo_url,
              cat.category_id, cat.category_name
       FROM jobs j
       JOIN companies c ON c.company_id = j.company_id
       JOIN job_categories cat ON cat.category_id = j.category_id
       ${whereClause}
       ORDER BY j.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM jobs j ${whereClause}`,
      params
    );

    const jobsWithSkills = await attachSkills(jobs);

    res.json({
      success: true,
      total: countRows[0].total,
      page: Number(page),
      limit: Number(limit),
      jobs: jobsWithSkills
    });
  } catch (err) {
    console.error('List jobs error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching jobs' });
  }
});

// GET /api/jobs/categories - for filter dropdowns
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await pool.query('SELECT category_id, category_name FROM job_categories ORDER BY category_name');
    res.json({ success: true, categories });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error fetching categories' });
  }
});

// GET /api/jobs/:id - job details (also logs a view if authenticated)
router.get('/:id', optionalAuthenticate, async (req, res) => {
  try {
    const jobId = req.params.id;
    const [jobs] = await pool.query(
      `SELECT j.*, c.company_name, c.logo_url, c.website, cat.category_name
       FROM jobs j
       JOIN companies c ON c.company_id = j.company_id
       JOIN job_categories cat ON cat.category_id = j.category_id
       WHERE j.job_id = ?`,
      [jobId]
    );
    if (jobs.length === 0) return res.status(404).json({ success: false, message: 'Job not found' });

    const [withSkills] = [await attachSkills(jobs)];
    const job = withSkills[0];

    if (req.user) {
      await pool.query('INSERT INTO job_views (user_id, job_id) VALUES (?, ?)', [req.user.userId, jobId]);
    }

    res.json({ success: true, job });
  } catch (err) {
    console.error('Get job details error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching job details' });
  }
});

// POST /api/jobs - create job posting (employer/admin only)
router.post('/', authenticate, authorizeRoles('employer', 'admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      title, company_id, category_id, description, location,
      job_type, experience_level, salary_min, salary_max, skills = []
    } = req.body;

    if (!title || !company_id || !category_id) {
      return res.status(400).json({ success: false, message: 'title, company_id and category_id are required' });
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO jobs (title, company_id, category_id, description, location, job_type,
                          experience_level, salary_min, salary_max, posted_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, company_id, category_id, description || null, location || null,
       job_type || 'full-time', experience_level || 'entry',
       salary_min || null, salary_max || null, req.user.userId]
    );

    const jobId = result.insertId;

    for (const s of skills) {
      await conn.query(
        `INSERT INTO job_skills (job_id, skill_id, importance) VALUES (?, ?, ?)`,
        [jobId, s.skill_id, s.importance || 'required']
      );
    }

    await conn.commit();
    res.status(201).json({ success: true, message: 'Job posted successfully', job_id: jobId });
  } catch (err) {
    await conn.rollback();
    console.error('Create job error:', err);
    res.status(500).json({ success: false, message: 'Server error creating job' });
  } finally {
    conn.release();
  }
});

module.exports = router;
