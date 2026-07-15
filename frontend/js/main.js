/**
 * Shared UI module - rendered on every page.
 * Handles navbar state, common helpers, and reusable card markup.
 */

function renderNavbar(activePage = '') {
  const loggedIn = Storage.isLoggedIn();
  const user = Storage.getUser();

  const links = `
    <a href="jobs.html" class="${activePage === 'jobs' ? 'active' : ''}">Browse Jobs</a>
    ${loggedIn ? `<a href="dashboard.html" class="${activePage === 'dashboard' ? 'active' : ''}">Recommended</a>` : ''}
    ${loggedIn ? `<a href="profile.html" class="${activePage === 'profile' ? 'active' : ''}">My Profile</a>` : ''}
  `;

  const cta = loggedIn
    ? `<span style="font-size:0.85rem;color:var(--text-muted);margin-right:6px;">Hi, ${escapeHtml((user && user.full_name) || 'there').split(' ')[0]}</span>
       <button class="btn btn-outline btn-sm" id="logoutBtn">Logout</button>`
    : `<a href="login.html" class="btn btn-outline btn-sm">Log in</a>
       <a href="register.html" class="btn btn-primary btn-sm">Sign up</a>`;

  const nav = document.getElementById('navbar');
  if (!nav) return;
  nav.innerHTML = `
    <div class="container">
      <a href="index.html" class="brand">Job<span>Match</span></a>
      <div class="nav-links">${links}</div>
      <div class="nav-cta">${cta}</div>
    </div>
  `;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      Storage.logout();
      window.location.href = 'index.html';
    });
  }
}

// Redirect to login if the page requires auth
function requireAuth() {
  if (!Storage.isLoggedIn()) {
    window.location.href = 'login.html';
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function formatSalary(min, max) {
  if (!min && !max) return 'Not disclosed';
  const fmt = (n) => `₹${(n / 100000).toFixed(1)}L`;
  if (min && max) return `${fmt(min)} - ${fmt(max)}`;
  return fmt(min || max);
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  return new Date(dateStr).toLocaleDateString();
}

function matchBadgeClass(score) {
  if (score >= 70) return '';
  if (score >= 40) return 'mid';
  return 'low';
}

/**
 * Renders a job card. `job` may or may not include match_score/skills
 * depending on which endpoint produced it.
 */
function jobCardHTML(job) {
  const skills = (job.skills || []).slice(0, 4);
  const scoreBadge = (job.match_score !== undefined)
    ? `<span class="match-badge ${matchBadgeClass(job.match_score)}">${job.match_score}% match</span>`
    : '';

  return `
    <div class="job-card" data-job-id="${job.job_id}">
      <div class="job-card-top">
        <div>
          <div class="job-title">${escapeHtml(job.title)}</div>
          <div class="job-company">${escapeHtml(job.company_name)}${job.location ? ' · ' + escapeHtml(job.location) : ''}</div>
        </div>
        ${scoreBadge}
      </div>
      <div class="job-meta">
        <span>${escapeHtml(job.job_type || '')}</span>
        <span>${escapeHtml(job.experience_level || '')}</span>
        ${job.category_name ? `<span>${escapeHtml(job.category_name)}</span>` : ''}
      </div>
      ${skills.length ? `<div class="skill-tags">${skills.map(s => `<span class="skill-tag">${escapeHtml(s.skill_name)}</span>`).join('')}</div>` : ''}
      <div class="job-card-footer">
        <span class="salary">${formatSalary(job.salary_min, job.salary_max)}</span>
        <a href="job-details.html?id=${job.job_id}" class="btn btn-primary btn-sm">View</a>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const active = document.body.dataset.page || '';
  renderNavbar(active);
});
