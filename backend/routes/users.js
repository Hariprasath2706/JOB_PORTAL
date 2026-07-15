const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { authenticate } = require('../middleware/auth');

// GET /api/users/me - current profile + skills
router.get('/me', authenticate, async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT user_id, full_name, email, role, experience_level, preferred_location,
              preferred_job_type, expected_salary_min, expected_salary_max, bio, created_at
       FROM users WHERE user_id = ?`,
      [req.user.userId]
    );
    if (users.length === 0) return res.status(404).json({ success: false, message: 'User not found' });

    const [skills] = await pool.query(
      `SELECT s.skill_id, s.skill_name, us.proficiency
       FROM user_skills us JOIN skills s ON s.skill_id = us.skill_id
       WHERE us.user_id = ?`,
      [req.user.userId]
    );

    res.json({ success: true, user: { ...users[0], skills } });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching profile' });
  }
});

// PUT /api/users/me - update profile fields used by the recommender
router.put('/me', authenticate, async (req, res) => {
  try {
    const {
      full_name, experience_level, preferred_location,
      preferred_job_type, expected_salary_min, expected_salary_max, bio
    } = req.body;

    await pool.query(
      `UPDATE users SET
         full_name = COALESCE(?, full_name),
         experience_level = COALESCE(?, experience_level),
         preferred_location = COALESCE(?, preferred_location),
         preferred_job_type = COALESCE(?, preferred_job_type),
         expected_salary_min = ?,
         expected_salary_max = ?,
         bio = COALESCE(?, bio)
       WHERE user_id = ?`,
      [
        full_name || null, experience_level || null, preferred_location || null,
        preferred_job_type || null,
        expected_salary_min !== undefined ? expected_salary_min : null,
        expected_salary_max !== undefined ? expected_salary_max : null,
        bio || null,
        req.user.userId
      ]
    );

    res.json({ success: true, message: 'Profile updated' });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, message: 'Server error updating profile' });
  }
});

// PUT /api/users/me/skills - replace the user's skill set
// body: { skills: [{ skill_id, proficiency }] }  OR  { skillNames: ["React", "Node.js"] }
router.put('/me/skills', authenticate, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { skills = [], skillNames = [] } = req.body;
    await conn.beginTransaction();

    let skillIds = skills.map(s => s.skill_id);

    // Allow adding by plain names too (auto-creates unknown skills)
    for (const name of skillNames) {
      const trimmed = name.trim();
      if (!trimmed) continue;
      const [existing] = await conn.query('SELECT skill_id FROM skills WHERE skill_name = ?', [trimmed]);
      let skillId;
      if (existing.length > 0) {
        skillId = existing[0].skill_id;
      } else {
        const [inserted] = await conn.query('INSERT INTO skills (skill_name) VALUES (?)', [trimmed]);
        skillId = inserted.insertId;
      }
      skillIds.push(skillId);
      skills.push({ skill_id: skillId, proficiency: 'intermediate' });
    }

    await conn.query('DELETE FROM user_skills WHERE user_id = ?', [req.user.userId]);

    for (const s of skills) {
      await conn.query(
        `INSERT INTO user_skills (user_id, skill_id, proficiency) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE proficiency = VALUES(proficiency)`,
        [req.user.userId, s.skill_id, s.proficiency || 'intermediate']
      );
    }

    await conn.commit();
    res.json({ success: true, message: 'Skills updated' });
  } catch (err) {
    await conn.rollback();
    console.error('Update skills error:', err);
    res.status(500).json({ success: false, message: 'Server error updating skills' });
  } finally {
    conn.release();
  }
});

module.exports = router;
