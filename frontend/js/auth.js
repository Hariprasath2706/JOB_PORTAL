// Handles both login.html and register.html forms

function showAlert(el, message, type = 'error') {
  el.textContent = message;
  el.className = `alert ${type}`;
  el.style.display = 'block';
}

document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, skip straight to dashboard
  if (Storage.isLoggedIn() && (document.getElementById('loginForm') || document.getElementById('registerForm'))) {
    window.location.href = 'dashboard.html';
    return;
  }

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('alertBox');
      const btn = document.getElementById('loginBtn');
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      btn.disabled = true;
      btn.textContent = 'Logging in...';
      try {
        const data = await API.login({ email, password });
        Storage.setToken(data.token);
        Storage.setUser(data.user);
        window.location.href = 'dashboard.html';
      } catch (err) {
        showAlert(alertBox, err.message);
        btn.disabled = false;
        btn.textContent = 'Log in';
      }
    });
  }

  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('alertBox');
      const btn = document.getElementById('registerBtn');

      const full_name = document.getElementById('fullName').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      const role = document.getElementById('role').value;

      if (password !== confirmPassword) {
        showAlert(alertBox, 'Passwords do not match');
        return;
      }
      if (password.length < 6) {
        showAlert(alertBox, 'Password must be at least 6 characters');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Creating account...';
      try {
        const data = await API.register({ full_name, email, password, role });
        Storage.setToken(data.token);
        Storage.setUser(data.user);
        window.location.href = 'profile.html';
      } catch (err) {
        showAlert(alertBox, err.message);
        btn.disabled = false;
        btn.textContent = 'Create account';
      }
    });
  }
});
