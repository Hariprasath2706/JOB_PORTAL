let allSkills = [];
let selectedSkills = []; // [{ skill_id, skill_name, proficiency }]

document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();

  const form = document.getElementById('profileForm');
  const alertBox = document.getElementById('alertBox');
  const chipInput = document.getElementById('chipInput');
  const chipContainer = document.getElementById('chipContainer');
  const suggestionsBox = document.getElementById('skillSuggestions');

  try {
    const [{ user }, skillsData] = await Promise.all([API.getProfile(), API.getAllSkills()]);
    allSkills = skillsData.skills;
    selectedSkills = user.skills.map(s => ({ skill_id: s.skill_id, skill_name: s.skill_name, proficiency: s.proficiency }));

    document.getElementById('fullName').value = user.full_name || '';
    document.getElementById('experienceLevel').value = user.experience_level || 'entry';
    document.getElementById('preferredLocation').value = user.preferred_location || '';
    document.getElementById('preferredJobType').value = user.preferred_job_type || 'full-time';
    document.getElementById('salaryMin').value = user.expected_salary_min || '';
    document.getElementById('salaryMax').value = user.expected_salary_max || '';
    document.getElementById('bio').value = user.bio || '';

    renderChips();
  } catch (err) {
    showAlert(alertBox, err.message);
  }

  function renderChips() {
    chipContainer.querySelectorAll('.chip').forEach(c => c.remove());
    selectedSkills.forEach(s => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.innerHTML = `${escapeHtml(s.skill_name)} <span class="remove" data-id="${s.skill_id}">&times;</span>`;
      chipContainer.insertBefore(chip, chipInput);
    });
    chipContainer.querySelectorAll('.remove').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedSkills = selectedSkills.filter(s => String(s.skill_id) !== btn.dataset.id);
        renderChips();
      });
    });
  }

  function addSkillByName(name) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existingMaster = allSkills.find(s => s.skill_name.toLowerCase() === trimmed.toLowerCase());
    const alreadyAdded = selectedSkills.some(s => s.skill_name.toLowerCase() === trimmed.toLowerCase());
    if (alreadyAdded) return;

    if (existingMaster) {
      selectedSkills.push({ skill_id: existingMaster.skill_id, skill_name: existingMaster.skill_name, proficiency: 'intermediate' });
    } else {
      // new skill - will be created server-side by name
      selectedSkills.push({ skill_id: null, skill_name: trimmed, proficiency: 'intermediate' });
    }
    chipInput.value = '';
    suggestionsBox.innerHTML = '';
    renderChips();
  }

  chipInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkillByName(chipInput.value);
    }
  });

  chipInput.addEventListener('input', () => {
    const q = chipInput.value.trim().toLowerCase();
    if (!q) { suggestionsBox.innerHTML = ''; return; }
    const matches = allSkills
      .filter(s => s.skill_name.toLowerCase().includes(q))
      .filter(s => !selectedSkills.some(sel => sel.skill_id === s.skill_id))
      .slice(0, 6);
    suggestionsBox.innerHTML = matches.map(m =>
      `<div class="suggestion-item" data-name="${escapeHtml(m.skill_name)}" style="padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--border);font-size:0.85rem;">${escapeHtml(m.skill_name)}</div>`
    ).join('');
    suggestionsBox.querySelectorAll('.suggestion-item').forEach(item => {
      item.addEventListener('click', () => addSkillByName(item.dataset.name));
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('saveBtn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      await API.updateProfile({
        full_name: document.getElementById('fullName').value.trim(),
        experience_level: document.getElementById('experienceLevel').value,
        preferred_location: document.getElementById('preferredLocation').value.trim(),
        preferred_job_type: document.getElementById('preferredJobType').value,
        expected_salary_min: Number(document.getElementById('salaryMin').value) || null,
        expected_salary_max: Number(document.getElementById('salaryMax').value) || null,
        bio: document.getElementById('bio').value.trim()
      });

      const named = selectedSkills.filter(s => !s.skill_id).map(s => s.skill_name);
      const withIds = selectedSkills.filter(s => s.skill_id).map(s => ({ skill_id: s.skill_id, proficiency: s.proficiency }));
      await API.updateSkills({ skills: withIds, skillNames: named });

      // reflect updated name in stored user object
      const user = Storage.getUser();
      if (user) {
        user.full_name = document.getElementById('fullName').value.trim();
        Storage.setUser(user);
      }

      showAlert(alertBox, 'Profile updated successfully!', 'success');
    } catch (err) {
      showAlert(alertBox, err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Profile';
    }
  });
});
