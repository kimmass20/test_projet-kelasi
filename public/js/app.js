/* ================================================================
   Kelasi â€” Frontend SPA (hash-based routing)
   ================================================================ */

// â”€â”€â”€ STATE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let currentUser = null;
let chartInstance = null;

// â”€â”€â”€ HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function esc(s) {
  if (s == null) return '';
  const d = document.createElement('div');
  d.textContent = String(s);
  return d.innerHTML;
}

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data;
}

function toast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.remove(); }, 3500);
}

function formatDate(d) {
  if (!d) return 'â€”';
  return new Date(d).toLocaleDateString('fr-FR');
}

function loading() {
  return '<div class="loader"><div class="spinner"></div></div>';
}

// â”€â”€â”€ MODAL SYSTEM â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

document.addEventListener('click', e => {
  if (e.target.id === 'modal-overlay' || e.target.id === 'modal-close') closeModal();
});

// â”€â”€â”€ AUTH â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function checkAuth() {
  try {
    const data = await api('/auth/me');
    currentUser = data.user;
  } catch {
    currentUser = null;
  }
}

async function logout() {
  try { await api('/auth/logout', { method: 'POST' }); } catch {}
  currentUser = null;
  navigate('#/login');
}

// â”€â”€â”€ ROUTER â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function navigate(hash) {
  window.location.hash = hash;
}

function getHash() {
  return window.location.hash || '#/login';
}

async function router() {
  await checkAuth();
  const hash = getHash();

  if (!currentUser && hash !== '#/login') {
    navigate('#/login');
    return;
  }
  if (currentUser && hash === '#/login') {
    navigate('#/dashboard');
    return;
  }

  updateNavbar();
  const app = document.getElementById('app');

  const routes = {
    '#/login': renderLogin,
    '#/dashboard': renderDashboard,
    '#/classes': renderClasses,
    '#/subjects': renderSubjects,
    '#/users': renderUsers,
    '#/assignments': renderAssignments,
    '#/grades/entry': renderGradesEntry,
    '#/absences/entry': renderAbsencesEntry,
    '#/my-classes': renderMyClasses,
    '#/grades': renderStudentGrades,
    '#/absences': renderStudentAbsences,
    '#/averages': renderStudentAverages,
  };

  const render = routes[hash];
  if (render) {
    app.innerHTML = loading();
    await render(app);
  } else {
    app.innerHTML = '<div class="empty-state"><div class="icon">404</div><p>Page introuvable</p></div>';
  }
}

window.addEventListener('hashchange', router);

// â”€â”€â”€ NAVBAR â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function updateNavbar() {
  const nav = document.getElementById('navbar');
  const links = document.getElementById('navbar-links');
  const userEl = document.getElementById('navbar-user');

  if (!currentUser) {
    nav.classList.add('hidden');
    return;
  }
  nav.classList.remove('hidden');

  const role = currentUser.role;
  let items = [];

  if (role === 'admin') {
    items = [
      { hash: '#/dashboard', label: 'Tableau de bord' },
      { hash: '#/classes', label: 'Classes' },
      { hash: '#/subjects', label: 'MatiÃ¨res' },
      { hash: '#/users', label: 'Utilisateurs' },
      { hash: '#/assignments', label: 'Affectations' },
    ];
  } else if (role === 'teacher') {
    items = [
      { hash: '#/dashboard', label: 'Tableau de bord' },
      { hash: '#/my-classes', label: 'Mes classes' },
      { hash: '#/grades/entry', label: 'Saisie notes' },
      { hash: '#/absences/entry', label: 'Saisie absences' },
    ];
  } else {
    items = [
      { hash: '#/dashboard', label: 'Tableau de bord' },
      { hash: '#/grades', label: 'Mes notes' },
      { hash: '#/absences', label: 'Mes absences' },
      { hash: '#/averages', label: 'Mes moyennes' },
    ];
  }

  const current = getHash();
  links.innerHTML = items.map(i =>
    `<a href="${i.hash}" class="${current === i.hash ? 'active' : ''}">${esc(i.label)}</a>`
  ).join('');

  userEl.textContent = `${currentUser.first_name} ${currentUser.last_name}`;

  // burger
  const burger = document.getElementById('burger-btn');
  const menu = document.getElementById('navbar-menu');
  burger.onclick = () => {
    burger.classList.toggle('active');
    menu.classList.toggle('open');
  };
  // close menu on link click (mobile)
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    burger.classList.remove('active');
    menu.classList.remove('open');
  }));

  // logout
  document.getElementById('logout-btn').onclick = logout;
}

// ================================================================
//  LOGIN / REGISTER
// ================================================================
