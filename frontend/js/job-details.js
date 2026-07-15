document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const jobId = params.get('id');
  const container = document.getElementById('jobDetailContainer');
  const similarContainer = document.getElementById('similarJobs');

  if (!jobId) {
    container.innerHTML = '<div class="empty-state"><h3>No job specified</h3></div>';
    return;
  }

  try {
    const { job } = await API.getJobDetails(jobId);

    const loggedIn = Storage.isLoggedIn();
    const skillsHtml = (job.skills || [])
      .map(s => `<span class="skill-tag ${s.importance === 'required' ? '' : ''}">${escapeHtml(s.skill_name)} ${s.importance === 'preferred' ? '(preferred)' : ''}</span>`)
      .join('');

    container.innerHTML = `
      <div class="job-detail-header">
        <div class="job-card-top">
          <div>
            <div class="job-title">${escapeHtml(job.title)}</div>
            <div class="job-company">${escapeHtml(job.company_name)} · ${escapeHtml(job.location || 'Location not specified')}</div>
          </div>
        </div>
        <div class="job-meta" style="margin-top:12px;">
          <span>${escapeHtml(job.job_type)}</span>
          <span>${escapeHtml(job.experience_level)}</span>
          <span>${escapeHtml(job.category_name)}</span>
          <span>${formatSalary(job.salary_min, job.salary_max)}</span>
          <span>Posted ${timeAgo(job.created_at)}</span>
        </div>
        <div style="margin-top:16px;">
          <h3 style="font-size:0.95rem;margin-bottom:8px;">Skills</h3>
          <div class="skill-tags">${skillsHtml || '<span style="color:var(--text-muted);font-size:0.85rem;">No specific skills listed</span>'}</div>
        </div>
        <div style="margin-top:18px;display:flex;gap:10px;">
          <button id="applyBtn" class="btn btn-primary">${loggedIn ? 'Apply Now' : 'Log in to Apply'}</button>
          <button id="saveBtn" class="btn btn-outline">${loggedIn ? 'Save Job' : 'Log in to Save'}</button>
        </div>
        <div id="actionMsg" style="margin-top:10px;font-size:0.85rem;"></div>
      </div>

      <div class="job-detail-header">
        <h3 style="font-size:1rem;margin-bottom:10px;">About this role</h3>
        <p style="color:var(--text-dark);white-space:pre-line;">${escapeHtml(job.description || 'No description provided.')}</p>
      </div>
    `;

    document.getElementById('applyBtn').addEventListener('click', async () => {
      const msg = document.getElementById('actionMsg');
      if (!loggedIn) { window.location.href = 'login.html'; return; }
      try {
        await API.applyToJob(jobId);
        msg.style.color = 'var(--accent)';
        msg.textContent = 'Application submitted successfully!';
        document.getElementById('applyBtn').disabled = true;
        document.getElementById('applyBtn').textContent = 'Applied';
      } catch (err) {
        msg.style.color = 'var(--danger)';
        msg.textContent = err.message;
      }
    });

    document.getElementById('saveBtn').addEventListener('click', async () => {
      const msg = document.getElementById('actionMsg');
      if (!loggedIn) { window.location.href = 'login.html'; return; }
      try {
        await API.saveJob(jobId);
        msg.style.color = 'var(--accent)';
        msg.textContent = 'Job saved to your list.';
      } catch (err) {
        msg.style.color = 'var(--danger)';
        msg.textContent = err.message;
      }
    });

  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h3>Couldn't load this job</h3><p>${escapeHtml(err.message)}</p></div>`;
    return;
  }

  // Similar jobs (content-based on shared skills)
  try {
    const { similar_jobs } = await API.getSimilarJobs(jobId);
    if (similar_jobs.length === 0) {
      similarContainer.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;">No similar jobs found right now.</p>';
    } else {
      similarContainer.innerHTML = similar_jobs.map(j => `
        <a href="job-details.html?id=${j.job_id}" class="job-card" style="text-decoration:none;">
          <div class="job-card-top">
            <div>
              <div class="job-title">${escapeHtml(j.title)}</div>
              <div class="job-company">${escapeHtml(j.company_name)}${j.location ? ' · ' + escapeHtml(j.location) : ''}</div>
            </div>
            <span class="match-badge">${j.similarity}% similar</span>
          </div>
        </a>
      `).join('');
    }
  } catch (err) {
    similarContainer.innerHTML = '';
  }
});
