document.addEventListener('DOMContentLoaded', async () => {
  const listEl = document.getElementById('jobList');
  const searchInput = document.getElementById('searchInput');
  const locationInput = document.getElementById('locationFilter');
  const typeSelect = document.getElementById('typeFilter');
  const expSelect = document.getElementById('expFilter');
  const categorySelect = document.getElementById('categoryFilter');
  const resultCount = document.getElementById('resultCount');

  // Populate category filter
  try {
    const { categories } = await API.getJobCategories();
    categorySelect.innerHTML = '<option value="">All categories</option>' +
      categories.map(c => `<option value="${c.category_id}">${escapeHtml(c.category_name)}</option>`).join('');
  } catch (err) { /* non-fatal */ }

  async function loadJobs() {
    listEl.innerHTML = '<div class="loader">Loading jobs...</div>';
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (locationInput.value.trim()) params.set('location', locationInput.value.trim());
    if (typeSelect.value) params.set('job_type', typeSelect.value);
    if (expSelect.value) params.set('experience_level', expSelect.value);
    if (categorySelect.value) params.set('category_id', categorySelect.value);

    try {
      const data = await API.getJobs(params.toString());
      resultCount.textContent = `${data.total} job${data.total === 1 ? '' : 's'} found`;
      if (data.jobs.length === 0) {
        listEl.innerHTML = `<div class="empty-state"><h3>No jobs match your filters</h3><p>Try broadening your search.</p></div>`;
        return;
      }
      listEl.innerHTML = data.jobs.map(jobCardHTML).join('');
    } catch (err) {
      listEl.innerHTML = `<div class="empty-state"><h3>Couldn't load jobs</h3><p>${escapeHtml(err.message)}</p></div>`;
    }
  }

  let debounceTimer;
  const debouncedLoad = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadJobs, 350);
  };

  [searchInput, locationInput].forEach(el => el.addEventListener('input', debouncedLoad));
  [typeSelect, expSelect, categorySelect].forEach(el => el.addEventListener('change', loadJobs));

  // Pre-fill search from query string (e.g. from homepage search box)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('search')) searchInput.value = urlParams.get('search');

  loadJobs();
});
