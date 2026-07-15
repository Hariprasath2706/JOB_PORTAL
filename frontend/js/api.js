/**
 * Central data layer.
 * Every page talks to the backend only through the functions in `API`.
 * Keeps fetch/localStorage/token logic in one place, same pattern
 * used across the JobNest / HireHub builds.
 */
const API_BASE_URL = 'http://localhost:5000/api';

const Storage = {
  getToken: () => localStorage.getItem('jrs_token'),
  setToken: (token) => localStorage.setItem('jrs_token', token),
  clearToken: () => localStorage.removeItem('jrs_token'),

  getUser: () => {
    const raw = localStorage.getItem('jrs_user');
    return raw ? JSON.parse(raw) : null;
  },
  setUser: (user) => localStorage.setItem('jrs_user', JSON.stringify(user)),
  clearUser: () => localStorage.removeItem('jrs_user'),

  isLoggedIn: () => !!localStorage.getItem('jrs_token'),

  logout: () => {
    localStorage.removeItem('jrs_token');
    localStorage.removeItem('jrs_user');
  }
};

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = Storage.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (networkErr) {
    throw new Error('Unable to reach the server. Is the backend running on port 5000?');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && auth) {
      // token invalid/expired -> force re-login
      Storage.logout();
    }
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

const API = {
  // ---------- Auth ----------
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),

  // ---------- Profile ----------
  getProfile: () => request('/users/me', { auth: true }),
  updateProfile: (payload) => request('/users/me', { method: 'PUT', body: payload, auth: true }),
  updateSkills: (payload) => request('/users/me/skills', { method: 'PUT', body: payload, auth: true }),

  // ---------- Skills master list ----------
  getAllSkills: () => request('/skills'),

  // ---------- Jobs ----------
  getJobs: (queryString = '') => request(`/jobs${queryString ? `?${queryString}` : ''}`, { auth: Storage.isLoggedIn() }),
  getJobCategories: () => request('/jobs/categories'),
  getJobDetails: (jobId) => request(`/jobs/${jobId}`, { auth: Storage.isLoggedIn() }),
  postJob: (payload) => request('/jobs', { method: 'POST', body: payload, auth: true }),

  // ---------- Applications / saved jobs ----------
  applyToJob: (jobId) => request(`/applications/${jobId}`, { method: 'POST', auth: true }),
  getMyApplications: () => request('/applications/me', { auth: true }),
  saveJob: (jobId) => request(`/applications/save/${jobId}`, { method: 'POST', auth: true }),
  unsaveJob: (jobId) => request(`/applications/save/${jobId}`, { method: 'DELETE', auth: true }),
  getSavedJobs: () => request('/applications/saved', { auth: true }),

  // ---------- Recommendations ----------
  getRecommendations: (limit = 10) => request(`/recommendations?limit=${limit}`, { auth: true }),
  getSimilarJobs: (jobId) => request(`/recommendations/similar/${jobId}`)
};
