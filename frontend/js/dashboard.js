document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();

  const listEl = document.getElementById('recommendationList');
  const statsEl = document.getElementById('sidebarStats');
  const emptyEl = document.getElementById('emptyState');

  try {
    const [recData, appsData, savedData] = await Promise.all([
      API.getRecommendations(12),
      API.getMyApplications(),
      API.getSavedJobs()
    ]);

    statsEl.innerHTML = `
      <div class="stat-row"><span>Applications sent</span><span class="stat-value">${appsData.applications.length}</span></div>
      <div class="stat-row"><span>Saved jobs</span><span class="stat-value">${savedData.saved_jobs.length}</span></div>
      <div class="stat-row"><span>Recommended for you</span><span class="stat-value">${recData.recommendations.length}</span></div>
    `;

    if (!recData.recommendations.length) {
      listEl.innerHTML = '';
      emptyEl.style.display = 'block';
      emptyEl.innerHTML = `
        <h3>No recommendations yet</h3>
        <p>${recData.message || 'Add a few skills to your profile so we can match you with relevant jobs.'}</p>
        <a href="profile.html" class="btn btn-primary" style="margin-top:14px;">Complete your profile</a>
      `;
      return;
    }

    listEl.innerHTML = recData.recommendations.map(jobCardHTML).join('');
  } catch (err) {
    listEl.innerHTML = `<div class="empty-state"><h3>Something went wrong</h3><p>${escapeHtml(err.message)}</p></div>`;
  }
});
