const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { generateRecommendations } = require('../utils/recommendationEngine');

// GET /api/recommendations - personalized job recommendations for the logged-in candidate
// query params: limit (default 10)
router.get('/', authenticate, async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 10;
    const userId = req.user.userId;

    // 1. Load user profile + skills
    const [userRows] = await pool.query(
      `SELECT user_id, experience_level, preferred_location,
              expected_salary_min, expected_salary_max
       FROM users WHERE user_id = ?`,
      [userId]
    );
    if (userRows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
    const profile = userRows[0];

    const [skillRows] = await pool.query(
      'SELECT skill_id FROM user_skills WHERE user_id = ?',
      [userId]
    );
    const skillIds = skillRows.map(r => r.skill_id);

    if (skillIds.length === 0) {
      return res.json({
        success: true,
        message: 'Add skills to your profile to get personalized recommendations',
        recommendations: []
      });
    }

    // 2. Load engagement history for category affinity
    const [appliedCats] = await pool.query(
      `SELECT DISTINCT j.category_id FROM applications a JOIN jobs j ON j.job_id = a.job_id WHERE a.user_id = ?`,
      [userId]
    );
    const [savedCats] = await pool.query(
      `SELECT DISTINCT j.category_id FROM saved_jobs sj JOIN jobs j ON j.job_id = sj.job_id WHERE sj.user_id = ?`,
      [userId]
    );
    const [viewedCats] = await pool.query(
      `SELECT j.category_id FROM job_views v JOIN jobs j ON j.job_id = v.job_id WHERE v.user_id = ? ORDER BY v.viewed_at DESC LIMIT 50`,
      [userId]
    );

    const engagementHistory = {
      appliedCategories: appliedCats.map(r => r.category_id),
      savedCategories: savedCats.map(r => r.category_id),
      viewedCategories: viewedCats.map(r => r.category_id)
    };

    // 3. Exclude jobs already applied to
    const [appliedJobIds] = await pool.query('SELECT job_id FROM applications WHERE user_id = ?', [userId]);
    const excludeIds = appliedJobIds.map(r => r.job_id);

    // 4. Load candidate job pool (open jobs, not yet applied to)
    const excludeClause = excludeIds.length ? `AND j.job_id NOT IN (${excludeIds.map(() => '?').join(',')})` : '';
    const [jobs] = await pool.query(
      `SELECT j.job_id, j.title, j.description, j.location, j.job_type, j.experience_level,
              j.salary_min, j.salary_max, j.created_at,
              c.company_name, c.logo_url,
              cat.category_id, cat.category_name
       FROM jobs j
       JOIN companies c ON c.company_id = j.company_id
       JOIN job_categories cat ON cat.category_id = j.category_id
       WHERE j.status = 'open' ${excludeClause}`,
      excludeIds
    );

    if (jobs.length === 0) {
      return res.json({ success: true, recommendations: [] });
    }

    // 5. Attach each job's required/preferred skills
    const jobIds = jobs.map(j => j.job_id);
    const [skillRelRows] = await pool.query(
      `SELECT job_id, skill_id, importance FROM job_skills WHERE job_id IN (?)`,
      [jobIds]
    );
    const skillsByJob = {};
    skillRelRows.forEach(r => {
      skillsByJob[r.job_id] = skillsByJob[r.job_id] || [];
      skillsByJob[r.job_id].push({ skill_id: r.skill_id, importance: r.importance });
    });
    const jobsWithSkills = jobs.map(j => ({ ...j, skills: skillsByJob[j.job_id] || [] }));

    // 6. Run the recommendation engine
    const scored = generateRecommendations(
      { ...profile, skillIds },
      jobsWithSkills,
      engagementHistory
    );

    res.json({
      success: true,
      recommendations: scored.slice(0, limit)
    });
  } catch (err) {
    console.error('Recommendations error:', err);
    res.status(500).json({ success: false, message: 'Server error generating recommendations' });
  }
});

// GET /api/recommendations/similar/:jobId - "jobs like this one" (public, content-based on skills)
router.get('/similar/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const [targetSkills] = await pool.query('SELECT skill_id FROM job_skills WHERE job_id = ?', [jobId]);
    const targetSkillIds = new Set(targetSkills.map(r => r.skill_id));

    if (targetSkillIds.size === 0) return res.json({ success: true, similar_jobs: [] });

    const [candidateJobs] = await pool.query(
      `SELECT j.job_id, j.title, j.location, j.job_type, c.company_name
       FROM jobs j JOIN companies c ON c.company_id = j.company_id
       WHERE j.status = 'open' AND j.job_id != ?`,
      [jobId]
    );

    const [allSkillRels] = await pool.query(
      `SELECT job_id, skill_id FROM job_skills WHERE job_id IN (?)`,
      [candidateJobs.length ? candidateJobs.map(j => j.job_id) : [0]]
    );
    const skillsByJob = {};
    allSkillRels.forEach(r => {
      skillsByJob[r.job_id] = skillsByJob[r.job_id] || [];
      skillsByJob[r.job_id].push(r.skill_id);
    });

    const ranked = candidateJobs
      .map(j => {
        const jobSkillIds = skillsByJob[j.job_id] || [];
        const overlap = jobSkillIds.filter(id => targetSkillIds.has(id)).length;
        const union = new Set([...jobSkillIds, ...targetSkillIds]).size;
        const similarity = union ? overlap / union : 0;
        return { ...j, similarity: Math.round(similarity * 100) };
      })
      .filter(j => j.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    res.json({ success: true, similar_jobs: ranked });
  } catch (err) {
    console.error('Similar jobs error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching similar jobs' });
  }
});

module.exports = router;
