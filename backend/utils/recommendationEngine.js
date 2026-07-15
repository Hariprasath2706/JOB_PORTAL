/**
 * Recommendation Engine
 * ----------------------
 * Content-based filtering (no external ML library needed).
 *
 * Final score for each job (0-100) is a weighted blend of:
 *   1. Skill Match   (55%) - overlap between the candidate's skills
 *                            and the job's required/preferred skills
 *   2. Experience Fit (15%) - how close the candidate's experience
 *                            level is to the job's level
 *   3. Location Fit   (10%) - exact / partial / remote match
 *   4. Category Affinity (15%) - derived from categories of jobs the
 *                            candidate has previously applied to / saved / viewed
 *   5. Salary Fit      (5%) - overlap between expected and offered salary range
 *
 * Weights are tunable via the WEIGHTS object below.
 */

const WEIGHTS = {
  skills: 0.55,
  experience: 0.15,
  location: 0.10,
  category: 0.15,
  salary: 0.05
};

const EXPERIENCE_ORDER = ['entry', 'junior', 'mid', 'senior', 'lead'];

/**
 * Skill match score using a weighted Jaccard-like overlap.
 * Required skills count double toward the job's "demand" side,
 * rewarding candidates who cover the must-haves.
 */
function skillMatchScore(userSkillIds, jobSkills) {
  if (!jobSkills.length) return 0;

  const userSet = new Set(userSkillIds);

  let requiredTotal = 0;
  let requiredMatched = 0;
  let preferredTotal = 0;
  let preferredMatched = 0;

  for (const js of jobSkills) {
    if (js.importance === 'required') {
      requiredTotal++;
      if (userSet.has(js.skill_id)) requiredMatched++;
    } else {
      preferredTotal++;
      if (userSet.has(js.skill_id)) preferredMatched++;
    }
  }

  const requiredScore = requiredTotal ? requiredMatched / requiredTotal : 1;
  const preferredScore = preferredTotal ? preferredMatched / preferredTotal : 1;

  // Required skills weigh 75%, preferred skills 25% of the sub-score
  return requiredScore * 0.75 + preferredScore * 0.25;
}

/**
 * Experience fit: 1.0 if exact match, decays with distance in the level order.
 * A candidate who is *more* experienced than required still scores reasonably
 * (over-qualified is better than under-qualified).
 */
function experienceFitScore(userLevel, jobLevel) {
  const uIdx = EXPERIENCE_ORDER.indexOf(userLevel);
  const jIdx = EXPERIENCE_ORDER.indexOf(jobLevel);
  if (uIdx === -1 || jIdx === -1) return 0.5;

  const distance = jIdx - uIdx; // positive => job needs more experience than user has
  if (distance === 0) return 1;
  if (distance === 1) return 0.6;   // slightly under-qualified
  if (distance < 0) return 0.8;     // over-qualified
  return Math.max(0, 1 - Math.abs(distance) * 0.3);
}

function locationFitScore(userLocation, jobLocation, jobType) {
  if (jobType === 'remote') return 1;
  if (!userLocation || !jobLocation) return 0.5;

  const u = userLocation.trim().toLowerCase();
  const j = jobLocation.trim().toLowerCase();

  if (u === j) return 1;
  // Partial match e.g. same city mentioned or same state code
  if (j.includes(u) || u.includes(j)) return 0.75;

  const uState = u.split(',').pop().trim();
  const jState = j.split(',').pop().trim();
  if (uState && uState === jState) return 0.4;

  return 0.1;
}

/**
 * Category affinity based on how often the user engaged
 * (applied > saved > viewed) with jobs in each category.
 */
function categoryAffinityScore(jobCategoryId, categoryEngagementMap) {
  if (!categoryEngagementMap || categoryEngagementMap.size === 0) return 0.5; // neutral, no history yet
  const max = Math.max(...categoryEngagementMap.values());
  const val = categoryEngagementMap.get(jobCategoryId) || 0;
  if (max === 0) return 0.5;
  return val / max;
}

function salaryFitScore(userMin, userMax, jobMin, jobMax) {
  if (!userMin && !userMax) return 0.5; // no preference set
  if (!jobMin && !jobMax) return 0.5;

  const uMin = userMin || 0;
  const uMax = userMax || Infinity;
  const jMin = jobMin || 0;
  const jMax = jobMax || Infinity;

  const overlapLow = Math.max(uMin, jMin);
  const overlapHigh = Math.min(uMax, jMax);

  if (overlapHigh >= overlapLow) return 1; // ranges overlap
  // ranges don't overlap - score decays with the gap
  const gap = overlapLow - overlapHigh;
  const span = Math.max(uMax - uMin, jMax - jMin, 1);
  return Math.max(0, 1 - gap / span);
}

/**
 * Build a Map<category_id, weighted_count> from a user's engagement history.
 * applied jobs weigh 3x, saved jobs 2x, viewed jobs 1x.
 */
function buildCategoryEngagementMap({ appliedCategories = [], savedCategories = [], viewedCategories = [] }) {
  const map = new Map();
  const add = (catId, weight) => map.set(catId, (map.get(catId) || 0) + weight);

  appliedCategories.forEach(c => add(c, 3));
  savedCategories.forEach(c => add(c, 2));
  viewedCategories.forEach(c => add(c, 1));

  return map;
}

/**
 * Main scoring function - returns a sorted list of jobs with score + breakdown.
 *
 * @param {Object} user - { experience_level, preferred_location, expected_salary_min, expected_salary_max, skillIds: number[] }
 * @param {Array} jobs - jobs joined with their job_skills, company, category
 * @param {Object} engagementHistory - { appliedCategories, savedCategories, viewedCategories }
 */
function generateRecommendations(user, jobs, engagementHistory) {
  const categoryMap = buildCategoryEngagementMap(engagementHistory);

  const scored = jobs.map(job => {
    const sSkill = skillMatchScore(user.skillIds, job.skills || []);
    const sExp = experienceFitScore(user.experience_level, job.experience_level);
    const sLoc = locationFitScore(user.preferred_location, job.location, job.job_type);
    const sCat = categoryAffinityScore(job.category_id, categoryMap);
    const sSal = salaryFitScore(user.expected_salary_min, user.expected_salary_max, job.salary_min, job.salary_max);

    const finalScore =
      sSkill * WEIGHTS.skills +
      sExp * WEIGHTS.experience +
      sLoc * WEIGHTS.location +
      sCat * WEIGHTS.category +
      sSal * WEIGHTS.salary;

    return {
      ...job,
      match_score: Math.round(finalScore * 100),
      score_breakdown: {
        skill_match: Math.round(sSkill * 100),
        experience_fit: Math.round(sExp * 100),
        location_fit: Math.round(sLoc * 100),
        category_affinity: Math.round(sCat * 100),
        salary_fit: Math.round(sSal * 100)
      }
    };
  });

  return scored.sort((a, b) => b.match_score - a.match_score);
}

module.exports = {
  generateRecommendations,
  skillMatchScore,
  experienceFitScore,
  locationFitScore,
  categoryAffinityScore,
  salaryFitScore
};
