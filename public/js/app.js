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
async function renderLogin(app) {
  app.innerHTML = `
  <div class="login-container">
    <div class="login-card">
      <h1>Kelasi</h1>
      <p class="subtitle">Plateforme de gestion scolaire</p>
      <div class="tabs">
        <button class="tab active" data-tab="login">Connexion</button>
        <button class="tab" data-tab="register">Inscription</button>
      </div>
      <div id="tab-login">
        <form id="login-form">
          <div class="form-group">
            <label>Email</label>
            <input type="email" class="form-control" name="email" required>
          </div>
          <div class="form-group">
            <label>Mot de passe</label>
            <input type="password" class="form-control" name="password" required>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Se connecter</button>
        </form>
      </div>
      <div id="tab-register" style="display:none">
        <form id="register-form">
          <div class="form-row">
            <div class="form-group">
              <label>PrÃ©nom</label>
              <input type="text" class="form-control" name="first_name" required>
            </div>
            <div class="form-group">
              <label>Nom</label>
              <input type="text" class="form-control" name="last_name" required>
            </div>
          </div>
          <div class="form-group">
            <label>Email</label>
            <input type="email" class="form-control" name="email" required>
          </div>
          <div class="form-group">
            <label>Mot de passe</label>
            <input type="password" class="form-control" name="password" required minlength="6">
          </div>
          <div class="form-group">
            <label>RÃ´le</label>
            <select class="form-control" name="role">
              <option value="student">Ã‰lÃ¨ve</option>
              <option value="teacher">Enseignant</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-block">S'inscrire</button>
        </form>
      </div>
    </div>
  </div>`;

  // tab switching
  app.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    app.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    const tab = t.dataset.tab;
    document.getElementById('tab-login').style.display = tab === 'login' ? '' : 'none';
    document.getElementById('tab-register').style.display = tab === 'register' ? '' : 'none';
  }));

  // login
  document.getElementById('login-form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/auth/login', { method: 'POST', body: { email: fd.get('email'), password: fd.get('password') } });
      navigate('#/dashboard');
    } catch (err) { toast(err.message, 'error'); }
  };

  // register
  document.getElementById('register-form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/auth/register', { method: 'POST', body: {
        first_name: fd.get('first_name'),
        last_name: fd.get('last_name'),
        email: fd.get('email'),
        password: fd.get('password'),
        role: fd.get('role'),
      } });
      toast('Compte crÃ©Ã© !', 'success');
      navigate('#/dashboard');
    } catch (err) { toast(err.message, 'error'); }
  };
}

// ================================================================
//  DASHBOARDS
// ================================================================
async function renderDashboard(app) {
  if (currentUser.role === 'admin') return renderAdminDashboard(app);
  if (currentUser.role === 'teacher') return renderTeacherDashboard(app);
  return renderStudentDashboard(app);
}

// â”€â”€â”€ ADMIN DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function renderAdminDashboard(app) {
  try {
    const stats = await api('/admin/stats');
    app.innerHTML = `
    <div class="page-header"><h1>Tableau de bord â€” Admin</h1></div>
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-value">${stats.classes}</div><div class="stat-label">Classes</div></div>
      <div class="stat-card"><div class="stat-value">${stats.subjects}</div><div class="stat-label">MatiÃ¨res</div></div>
      <div class="stat-card green"><div class="stat-value">${stats.teachers}</div><div class="stat-label">Enseignants</div></div>
      <div class="stat-card"><div class="stat-value">${stats.students}</div><div class="stat-label">Ã‰lÃ¨ves</div></div>
    </div>
    <div class="card">
      <div class="card-header"><h2>AccÃ¨s rapide</h2></div>
      <div class="quick-links">
        <a href="#/classes" class="quick-link">ðŸ“š GÃ©rer les classes</a>
        <a href="#/subjects" class="quick-link">ðŸ“– GÃ©rer les matiÃ¨res</a>
        <a href="#/users" class="quick-link">ðŸ‘¥ GÃ©rer les utilisateurs</a>
        <a href="#/assignments" class="quick-link">ðŸ”— Affectations</a>
      </div>
    </div>`;
  } catch (err) { toast(err.message, 'error'); }
}

// â”€â”€â”€ TEACHER DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function renderTeacherDashboard(app) {
  try {
    const [classes, subjects] = await Promise.all([
      api('/teacher/my-classes'),
      api('/teacher/my-subjects'),
    ]);
    app.innerHTML = `
    <div class="page-header"><h1>Tableau de bord â€” Enseignant</h1></div>
    <div class="stats-grid">
      <div class="stat-card"><div class="stat-value">${classes.length}</div><div class="stat-label">Mes classes</div></div>
      <div class="stat-card green"><div class="stat-value">${subjects.length}</div><div class="stat-label">Mes matiÃ¨res</div></div>
    </div>
    <div class="card" style="margin-bottom:1rem">
      <div class="card-header"><h2>Mes classes</h2></div>
      ${classes.length ? `<div class="table-wrapper"><table>
        <thead><tr><th>Classe</th><th>Niveau</th><th>AnnÃ©e</th></tr></thead>
        <tbody>${classes.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.level)}</td><td>${esc(c.school_year)}</td></tr>`).join('')}</tbody>
      </table></div>` : '<div class="empty-state"><p>Aucune classe assignÃ©e</p></div>'}
    </div>
    <div class="card">
      <div class="card-header"><h2>AccÃ¨s rapide</h2></div>
      <div class="quick-links">
        <a href="#/grades/entry" class="quick-link">ðŸ“ Saisir des notes</a>
        <a href="#/absences/entry" class="quick-link">ðŸ“‹ Saisir des absences</a>
        <a href="#/my-classes" class="quick-link">ðŸ‘¨â€ðŸ« Mes classes & Ã©lÃ¨ves</a>
      </div>
    </div>`;
  } catch (err) { toast(err.message, 'error'); }
}

// â”€â”€â”€ STUDENT DASHBOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function renderStudentDashboard(app) {
  try {
    const [averages, absences] = await Promise.all([
      api('/student/averages'),
      api('/student/absences'),
    ]);
    const gen = averages.general_average != null ? averages.general_average.toFixed(2) : 'â€”';
    const totalAbs = absences.counts ? absences.counts.total : 0;
    const subjects = averages.subjects || [];

    app.innerHTML = `
    <div class="page-header"><h1>Tableau de bord â€” Ã‰lÃ¨ve</h1></div>
    <div class="stats-grid">
      <div class="stat-card green"><div class="stat-value">${gen}</div><div class="stat-label">Moyenne gÃ©nÃ©rale</div></div>
      <div class="stat-card"><div class="stat-value">${subjects.length}</div><div class="stat-label">MatiÃ¨res</div></div>
      <div class="stat-card ${totalAbs > 5 ? 'red' : 'orange'}"><div class="stat-value">${totalAbs}</div><div class="stat-label">Absences</div></div>
    </div>
    <div class="card">
      <div class="card-header"><h2>Moyennes par matiÃ¨re</h2></div>
      <div class="chart-container"><canvas id="avg-chart"></canvas></div>
    </div>
    <div class="card" style="margin-top:1rem">
      <div class="card-header"><h2>AccÃ¨s rapide</h2></div>
      <div class="quick-links">
        <a href="#/grades" class="quick-link">ðŸ“Š Voir mes notes</a>
        <a href="#/absences" class="quick-link">ðŸ“‹ Voir mes absences</a>
        <a href="#/averages" class="quick-link">ðŸ“ˆ Voir mes moyennes</a>
      </div>
    </div>`;

    renderAvgChart(subjects);
  } catch (err) { toast(err.message, 'error'); }
}

function renderAvgChart(subjects) {
  if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
  const canvas = document.getElementById('avg-chart');
  if (!canvas || !subjects.length) return;
  chartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: subjects.map(s => s.subject_name),
      datasets: [{
        label: 'Moyenne',
        data: subjects.map(s => s.average),
        backgroundColor: subjects.map(s => s.average >= 10 ? '#10b981' : '#ef4444'),
        borderRadius: 4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 20, title: { display: true, text: 'Note /20' } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

// ================================================================
//  ADMIN â€” CLASSES
// ================================================================
async function renderClasses(app) {
  try {
    const classes = await api('/admin/classes');
    app.innerHTML = `
    <div class="page-header">
      <h1>Gestion des classes</h1>
      <button class="btn btn-primary" id="add-class-btn">+ Ajouter une classe</button>
    </div>
    <div class="card">
      ${classes.length ? `<div class="table-wrapper"><table>
        <thead><tr><th>Nom</th><th>Niveau</th><th>AnnÃ©e scolaire</th><th>Ã‰lÃ¨ves</th><th>MatiÃ¨res</th><th>Actions</th></tr></thead>
        <tbody>${classes.map(c => `<tr>
          <td><strong>${esc(c.name)}</strong></td>
          <td>${esc(c.level)}</td>
          <td>${esc(c.school_year)}</td>
          <td><span class="badge badge-blue">${c.student_count || 0}</span></td>
          <td>${(c.subjects || []).map(s => `<span class="badge badge-gray">${esc(s)}</span> `).join('')}</td>
          <td>
            <button class="btn btn-sm btn-outline edit-class" data-id="${c.id}">Modifier</button>
            <button class="btn btn-sm btn-danger del-class" data-id="${c.id}">Supprimer</button>
          </td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<div class="empty-state"><p>Aucune classe</p></div>'}
    </div>`;

    document.getElementById('add-class-btn').onclick = () => classModal();
    app.querySelectorAll('.edit-class').forEach(b => b.onclick = () => {
      const c = classes.find(x => x.id == b.dataset.id);
      if (c) classModal(c);
    });
    app.querySelectorAll('.del-class').forEach(b => b.onclick = async () => {
      if (!confirm('Supprimer cette classe ?')) return;
      try { await api(`/admin/classes/${b.dataset.id}`, { method: 'DELETE' }); toast('Classe supprimÃ©e', 'success'); router(); }
      catch (err) { toast(err.message, 'error'); }
    });
  } catch (err) { toast(err.message, 'error'); }
}

function classModal(existing) {
  const isEdit = !!existing;
  openModal(isEdit ? 'Modifier la classe' : 'Nouvelle classe', `
    <form id="class-form">
      <div class="form-group"><label>Nom</label><input class="form-control" name="name" required value="${esc(existing?.name || '')}"></div>
      <div class="form-group"><label>Niveau</label><input class="form-control" name="level" required value="${esc(existing?.level || '')}"></div>
      <div class="form-group"><label>AnnÃ©e scolaire</label><input class="form-control" name="school_year" required value="${esc(existing?.school_year || new Date().getFullYear() + '-' + (new Date().getFullYear()+1))}"></div>
      <div class="modal-footer"><button type="button" class="btn btn-outline" onclick="closeModal()">Annuler</button><button type="submit" class="btn btn-primary">${isEdit ? 'Modifier' : 'CrÃ©er'}</button></div>
    </form>`);
  document.getElementById('class-form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { name: fd.get('name'), level: fd.get('level'), school_year: fd.get('school_year') };
    try {
      if (isEdit) await api(`/admin/classes/${existing.id}`, { method: 'PUT', body });
      else await api('/admin/classes', { method: 'POST', body });
      closeModal(); toast(isEdit ? 'Classe modifiÃ©e' : 'Classe crÃ©Ã©e', 'success'); router();
    } catch (err) { toast(err.message, 'error'); }
  };
}

// ================================================================
//  ADMIN â€” SUBJECTS
// ================================================================
async function renderSubjects(app) {
  try {
    const subjects = await api('/admin/subjects');
    app.innerHTML = `
    <div class="page-header">
      <h1>Gestion des matiÃ¨res</h1>
      <button class="btn btn-primary" id="add-subject-btn">+ Ajouter une matiÃ¨re</button>
    </div>
    <div class="card">
      ${subjects.length ? `<div class="table-wrapper"><table>
        <thead><tr><th>Nom</th><th>Coefficient</th><th>Enseignants</th><th>Actions</th></tr></thead>
        <tbody>${subjects.map(s => `<tr>
          <td><strong>${esc(s.name)}</strong></td>
          <td><span class="badge badge-blue">${s.coefficient}</span></td>
          <td>${(s.teachers || []).map(t => `<span class="badge badge-green">${esc(t)}</span> `).join('')}</td>
          <td>
            <button class="btn btn-sm btn-outline edit-subject" data-id="${s.id}">Modifier</button>
            <button class="btn btn-sm btn-danger del-subject" data-id="${s.id}">Supprimer</button>
          </td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<div class="empty-state"><p>Aucune matiÃ¨re</p></div>'}
    </div>`;

    document.getElementById('add-subject-btn').onclick = () => subjectModal();
    app.querySelectorAll('.edit-subject').forEach(b => b.onclick = () => {
      const s = subjects.find(x => x.id == b.dataset.id);
      if (s) subjectModal(s);
    });
    app.querySelectorAll('.del-subject').forEach(b => b.onclick = async () => {
      if (!confirm('Supprimer cette matiÃ¨re ?')) return;
      try { await api(`/admin/subjects/${b.dataset.id}`, { method: 'DELETE' }); toast('MatiÃ¨re supprimÃ©e', 'success'); router(); }
      catch (err) { toast(err.message, 'error'); }
    });
  } catch (err) { toast(err.message, 'error'); }
}

function subjectModal(existing) {
  const isEdit = !!existing;
  openModal(isEdit ? 'Modifier la matiÃ¨re' : 'Nouvelle matiÃ¨re', `
    <form id="subject-form">
      <div class="form-group"><label>Nom</label><input class="form-control" name="name" required value="${esc(existing?.name || '')}"></div>
      <div class="form-group"><label>Coefficient</label><input type="number" min="1" max="10" step="1" class="form-control" name="coefficient" required value="${existing?.coefficient ?? 1}"></div>
      <div class="modal-footer"><button type="button" class="btn btn-outline" onclick="closeModal()">Annuler</button><button type="submit" class="btn btn-primary">${isEdit ? 'Modifier' : 'CrÃ©er'}</button></div>
    </form>`);
  document.getElementById('subject-form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { name: fd.get('name'), coefficient: parseInt(fd.get('coefficient')) };
    try {
      if (isEdit) await api(`/admin/subjects/${existing.id}`, { method: 'PUT', body });
      else await api('/admin/subjects', { method: 'POST', body });
      closeModal(); toast(isEdit ? 'MatiÃ¨re modifiÃ©e' : 'MatiÃ¨re crÃ©Ã©e', 'success'); router();
    } catch (err) { toast(err.message, 'error'); }
  };
}

// ================================================================
//  ADMIN â€” USERS
// ================================================================
async function renderUsers(app) {
  try {
    const users = await api('/admin/users');
    let filter = 'all';

    function renderTable() {
      const filtered = filter === 'all' ? users : users.filter(u => u.role === filter);
      const tbody = document.getElementById('users-tbody');
      if (!tbody) return;
      tbody.innerHTML = filtered.map(u => `<tr>
        <td><strong>${esc(u.first_name)} ${esc(u.last_name)}</strong></td>
        <td>${esc(u.email)}</td>
        <td><span class="badge badge-${u.role === 'admin' ? 'red' : u.role === 'teacher' ? 'green' : 'blue'}">${u.role}</span></td>
        <td>${u.role === 'student' ? esc(u.class_name || 'â€”') : (u.subjects || []).map(s => `<span class="badge badge-gray">${esc(s)}</span> `).join('') || 'â€”'}</td>
        <td>
          <button class="btn btn-sm btn-outline edit-user" data-id="${u.id}">Modifier</button>
          ${u.role !== 'admin' ? `<button class="btn btn-sm btn-danger del-user" data-id="${u.id}">Supprimer</button>` : ''}
        </td>
      </tr>`).join('');

      // rebind
      document.querySelectorAll('.edit-user').forEach(b => b.onclick = () => {
        const user = users.find(x => x.id == b.dataset.id);
        if (user) userModal(user);
      });
      document.querySelectorAll('.del-user').forEach(b => b.onclick = async () => {
        if (!confirm('Supprimer cet utilisateur ?')) return;
        try { await api(`/admin/users/${b.dataset.id}`, { method: 'DELETE' }); toast('Utilisateur supprimÃ©', 'success'); router(); }
        catch (err) { toast(err.message, 'error'); }
      });
    }

    app.innerHTML = `
    <div class="page-header">
      <h1>Gestion des utilisateurs</h1>
      <button class="btn btn-primary" id="add-user-btn">+ Ajouter un utilisateur</button>
    </div>
    <div class="filter-bar">
      <select class="form-control" id="user-filter">
        <option value="all">Tous les rÃ´les</option>
        <option value="admin">Administrateurs</option>
        <option value="teacher">Enseignants</option>
        <option value="student">Ã‰lÃ¨ves</option>
      </select>
    </div>
    <div class="card">
      <div class="table-wrapper"><table>
        <thead><tr><th>Nom</th><th>Email</th><th>RÃ´le</th><th>DÃ©tails</th><th>Actions</th></tr></thead>
        <tbody id="users-tbody"></tbody>
      </table></div>
    </div>`;

    renderTable();
    document.getElementById('user-filter').onchange = e => { filter = e.target.value; renderTable(); };
    document.getElementById('add-user-btn').onclick = () => userModal();
  } catch (err) { toast(err.message, 'error'); }
}

function userModal(existing) {
  const isEdit = !!existing;
  openModal(isEdit ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur', `
    <form id="user-form">
      <div class="form-row">
        <div class="form-group"><label>PrÃ©nom</label><input class="form-control" name="first_name" required value="${esc(existing?.first_name || '')}"></div>
        <div class="form-group"><label>Nom</label><input class="form-control" name="last_name" required value="${esc(existing?.last_name || '')}"></div>
      </div>
      <div class="form-group"><label>Email</label><input type="email" class="form-control" name="email" required value="${esc(existing?.email || '')}"></div>
      <div class="form-group"><label>Mot de passe${isEdit ? ' (laisser vide pour ne pas changer)' : ''}</label><input type="password" class="form-control" name="password" ${isEdit ? '' : 'required'} minlength="6"></div>
      <div class="form-group"><label>RÃ´le</label>
        <select class="form-control" name="role">
          <option value="student" ${existing?.role === 'student' ? 'selected' : ''}>Ã‰lÃ¨ve</option>
          <option value="teacher" ${existing?.role === 'teacher' ? 'selected' : ''}>Enseignant</option>
          <option value="admin" ${existing?.role === 'admin' ? 'selected' : ''}>Administrateur</option>
        </select>
      </div>
      <div class="modal-footer"><button type="button" class="btn btn-outline" onclick="closeModal()">Annuler</button><button type="submit" class="btn btn-primary">${isEdit ? 'Modifier' : 'CrÃ©er'}</button></div>
    </form>`);
  document.getElementById('user-form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      first_name: fd.get('first_name'),
      last_name: fd.get('last_name'),
      email: fd.get('email'),
      role: fd.get('role'),
    };
    const pwd = fd.get('password');
    if (pwd) body.password = pwd;
    try {
      if (isEdit) await api(`/admin/users/${existing.id}`, { method: 'PUT', body });
      else {
        if (!pwd) { toast('Mot de passe requis', 'error'); return; }
        await api('/admin/users', { method: 'POST', body });
      }
      closeModal(); toast(isEdit ? 'Utilisateur modifiÃ©' : 'Utilisateur crÃ©Ã©', 'success'); router();
    } catch (err) { toast(err.message, 'error'); }
  };
}

// ================================================================
//  ADMIN â€” ASSIGNMENTS
// ================================================================
async function renderAssignments(app) {
  try {
    const [assignments, classes, subjects, users] = await Promise.all([
      api('/admin/assignments'),
      api('/admin/classes'),
      api('/admin/subjects'),
      api('/admin/users'),
    ]);
    const teachers = users.filter(u => u.role === 'teacher');
    const students = users.filter(u => u.role === 'student');

    app.innerHTML = `
    <div class="page-header"><h1>Affectations</h1></div>
    <div class="assign-grid">
      <div class="card">
        <div class="card-header"><h2>Enseignant â†’ MatiÃ¨re</h2></div>
        <form id="ts-form" style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem">
          <select class="form-control" name="teacher_id" required style="flex:1;min-width:120px">
            <option value="">Enseignant...</option>
            ${teachers.map(t => `<option value="${t.id}">${esc(t.first_name)} ${esc(t.last_name)}</option>`).join('')}
          </select>
          <select class="form-control" name="subject_id" required style="flex:1;min-width:120px">
            <option value="">MatiÃ¨re...</option>
            ${subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}
          </select>
          <button type="submit" class="btn btn-primary btn-sm">Affecter</button>
        </form>
        <div class="table-wrapper"><table>
          <thead><tr><th>Enseignant</th><th>MatiÃ¨re</th><th></th></tr></thead>
          <tbody>${(assignments.teacher_subjects || []).map(a => `<tr>
            <td>${esc(a.teacher_name)}</td><td>${esc(a.subject_name)}</td>
            <td><button class="btn btn-sm btn-danger del-ts" data-tid="${a.teacher_id}" data-sid="${a.subject_id}">Ã—</button></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-header"><h2>MatiÃ¨re â†’ Classe</h2></div>
        <form id="cs-form" style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem">
          <select class="form-control" name="class_id" required style="flex:1;min-width:120px">
            <option value="">Classe...</option>
            ${classes.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
          <select class="form-control" name="subject_id" required style="flex:1;min-width:120px">
            <option value="">MatiÃ¨re...</option>
            ${subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}
          </select>
          <button type="submit" class="btn btn-primary btn-sm">Affecter</button>
        </form>
        <div class="table-wrapper"><table>
          <thead><tr><th>Classe</th><th>MatiÃ¨re</th><th></th></tr></thead>
          <tbody>${(assignments.class_subjects || []).map(a => `<tr>
            <td>${esc(a.class_name)}</td><td>${esc(a.subject_name)}</td>
            <td><button class="btn btn-sm btn-danger del-cs" data-cid="${a.class_id}" data-sid="${a.subject_id}">Ã—</button></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>
    <div class="card" style="margin-top:1.5rem">
      <div class="card-header"><h2>Ã‰lÃ¨ve â†’ Classe</h2></div>
      <form id="sc-form" style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem">
        <select class="form-control" name="student_id" required style="flex:1;min-width:120px">
          <option value="">Ã‰lÃ¨ve...</option>
          ${students.map(s => `<option value="${s.id}">${esc(s.first_name)} ${esc(s.last_name)}</option>`).join('')}
        </select>
        <select class="form-control" name="class_id" required style="flex:1;min-width:120px">
          <option value="">Classe...</option>
          ${classes.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select>
        <button type="submit" class="btn btn-primary btn-sm">Affecter</button>
      </form>
      <div class="table-wrapper"><table>
        <thead><tr><th>Ã‰lÃ¨ve</th><th>Classe</th><th></th></tr></thead>
        <tbody>${(assignments.student_classes || []).map(a => `<tr>
          <td>${esc(a.student_name)}</td><td>${esc(a.class_name)}</td>
          <td><button class="btn btn-sm btn-danger del-sc" data-stid="${a.student_id}" data-cid="${a.class_id}">Ã—</button></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;

    // Teacher-Subject
    document.getElementById('ts-form').onsubmit = async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api('/admin/assign/teacher-subject', { method: 'POST', body: { teacher_id: +fd.get('teacher_id'), subject_id: +fd.get('subject_id') } });
        toast('Affectation crÃ©Ã©e', 'success'); router();
      } catch (err) { toast(err.message, 'error'); }
    };
    app.querySelectorAll('.del-ts').forEach(b => b.onclick = async () => {
      try { await api('/admin/assign/teacher-subject', { method: 'DELETE', body: { teacher_id: +b.dataset.tid, subject_id: +b.dataset.sid } }); toast('SupprimÃ©', 'success'); router(); }
      catch (err) { toast(err.message, 'error'); }
    });

    // Class-Subject
    document.getElementById('cs-form').onsubmit = async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api('/admin/assign/class-subject', { method: 'POST', body: { class_id: +fd.get('class_id'), subject_id: +fd.get('subject_id') } });
        toast('Affectation crÃ©Ã©e', 'success'); router();
      } catch (err) { toast(err.message, 'error'); }
    };
    app.querySelectorAll('.del-cs').forEach(b => b.onclick = async () => {
      try { await api('/admin/assign/class-subject', { method: 'DELETE', body: { class_id: +b.dataset.cid, subject_id: +b.dataset.sid } }); toast('SupprimÃ©', 'success'); router(); }
      catch (err) { toast(err.message, 'error'); }
    });

    // Student-Class
    document.getElementById('sc-form').onsubmit = async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api('/admin/assign/student-class', { method: 'POST', body: { student_id: +fd.get('student_id'), class_id: +fd.get('class_id') } });
        toast('Affectation crÃ©Ã©e', 'success'); router();
      } catch (err) { toast(err.message, 'error'); }
    };
    app.querySelectorAll('.del-sc').forEach(b => b.onclick = async () => {
      try { await api('/admin/assign/student-class', { method: 'DELETE', body: { student_id: +b.dataset.stid, class_id: +b.dataset.cid } }); toast('SupprimÃ©', 'success'); router(); }
      catch (err) { toast(err.message, 'error'); }
    });
  } catch (err) { toast(err.message, 'error'); }
}

// ================================================================
//  TEACHER â€” GRADE ENTRY
// ================================================================
async function renderGradesEntry(app) {
  try {
    const [classes, subjects] = await Promise.all([
      api('/teacher/my-classes'),
      api('/teacher/my-subjects'),
    ]);

    app.innerHTML = `
    <div class="page-header"><h1>Saisie des notes</h1></div>
    <div class="card">
      <div class="filter-bar">
        <select class="form-control" id="ge-class">
          <option value="">Choisir une classe</option>
          ${classes.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select>
        <select class="form-control" id="ge-subject">
          <option value="">Choisir une matiÃ¨re</option>
          ${subjects.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}
        </select>
        <input type="text" class="form-control" id="ge-eval" placeholder="Ã‰valuation (ex: DS1)" style="min-width:140px">
        <input type="date" class="form-control" id="ge-date" value="${new Date().toISOString().split('T')[0]}" style="min-width:140px">
      </div>
      <div id="ge-students"></div>
    </div>`;

    const loadStudents = async () => {
      const classId = document.getElementById('ge-class').value;
      const cont = document.getElementById('ge-students');
      if (!classId) { cont.innerHTML = ''; return; }
      try {
        const students = await api(`/teacher/students/${classId}`);
        if (!students.length) { cont.innerHTML = '<div class="empty-state"><p>Aucun Ã©lÃ¨ve dans cette classe</p></div>'; return; }
        cont.innerHTML = `
        <div class="table-wrapper"><table>
          <thead><tr><th>Ã‰lÃ¨ve</th><th>Note (/20)</th><th>Coefficient</th></tr></thead>
          <tbody>${students.map(s => `<tr>
            <td>${esc(s.first_name)} ${esc(s.last_name)}</td>
            <td><input type="number" min="0" max="20" step="0.25" class="form-control grade-input" data-sid="${s.id}" placeholder="â€”"></td>
            <td><input type="number" min="1" max="10" step="1" class="form-control grade-coef" value="1"></td>
          </tr>`).join('')}</tbody>
        </table></div>
        <div style="margin-top:1rem;text-align:right">
          <button class="btn btn-success" id="save-grades-btn">Enregistrer les notes</button>
        </div>`;

        document.getElementById('save-grades-btn').onclick = async () => {
          const subjectId = document.getElementById('ge-subject').value;
          const evaluation = document.getElementById('ge-eval').value;
          const date = document.getElementById('ge-date').value;
          if (!subjectId) { toast('Choisissez une matiÃ¨re', 'warning'); return; }

          const rows = cont.querySelectorAll('tbody tr');
          let count = 0;
          for (const row of rows) {
            const val = row.querySelector('.grade-input').value;
            if (val === '') continue;
            const studentId = row.querySelector('.grade-input').dataset.sid;
            const coef = row.querySelector('.grade-coef').value || 1;
            try {
              await api('/teacher/grades', { method: 'POST', body: {
                student_id: +studentId, subject_id: +subjectId, class_id: +classId,
                value: +val, coefficient: +coef, evaluation, date
              } });
              count++;
            } catch (err) { toast(`Erreur pour l'Ã©lÃ¨ve ${studentId}: ${err.message}`, 'error'); }
          }
          if (count) toast(`${count} note(s) enregistrÃ©e(s)`, 'success');
        };
      } catch (err) { toast(err.message, 'error'); }
    };

    document.getElementById('ge-class').onchange = loadStudents;
  } catch (err) { toast(err.message, 'error'); }
}

// ================================================================
//  TEACHER â€” ABSENCE ENTRY
// ================================================================
async function renderAbsencesEntry(app) {
  try {
    const classes = await api('/teacher/my-classes');

    app.innerHTML = `
    <div class="page-header"><h1>Saisie des absences</h1></div>
    <div class="card">
      <div class="filter-bar">
        <select class="form-control" id="ae-class">
          <option value="">Choisir une classe</option>
          ${classes.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        </select>
        <input type="date" class="form-control" id="ae-date" value="${new Date().toISOString().split('T')[0]}" style="min-width:140px">
        <input type="number" min="1" max="10" class="form-control" id="ae-hours" value="1" placeholder="Heures" style="width:90px">
        <input type="text" class="form-control" id="ae-subject" placeholder="MatiÃ¨re (optionnel)" style="min-width:140px">
      </div>
      <div id="ae-students"></div>
    </div>`;

    document.getElementById('ae-class').onchange = async () => {
      const classId = document.getElementById('ae-class').value;
      const cont = document.getElementById('ae-students');
      if (!classId) { cont.innerHTML = ''; return; }
      try {
        const students = await api(`/teacher/students/${classId}`);
        if (!students.length) { cont.innerHTML = '<div class="empty-state"><p>Aucun Ã©lÃ¨ve</p></div>'; return; }
        cont.innerHTML = `
        <div class="table-wrapper"><table>
          <thead><tr><th><input type="checkbox" id="ae-all"></th><th>Ã‰lÃ¨ve</th><th>JustifiÃ©e</th></tr></thead>
          <tbody>${students.map(s => `<tr>
            <td><input type="checkbox" class="absence-check ae-student" data-sid="${s.id}"></td>
            <td>${esc(s.first_name)} ${esc(s.last_name)}</td>
            <td><input type="checkbox" class="absence-check ae-justified" data-sid="${s.id}"></td>
          </tr>`).join('')}</tbody>
        </table></div>
        <div style="margin-top:1rem;text-align:right">
          <button class="btn btn-warning" id="save-abs-btn">Enregistrer les absences</button>
        </div>`;

        document.getElementById('ae-all').onchange = e => {
          cont.querySelectorAll('.ae-student').forEach(c => { c.checked = e.target.checked; });
        };

        document.getElementById('save-abs-btn').onclick = async () => {
          const date = document.getElementById('ae-date').value;
          const hours = +document.getElementById('ae-hours').value || 1;
          const subject = document.getElementById('ae-subject').value;

          const absences = [];
          cont.querySelectorAll('.ae-student:checked').forEach(c => {
            const sid = +c.dataset.sid;
            const justified = cont.querySelector(`.ae-justified[data-sid="${sid}"]`)?.checked || false;
            absences.push({ student_id: sid, class_id: +classId, date, hours, subject, justified });
          });

          if (!absences.length) { toast('Cochez au moins un Ã©lÃ¨ve', 'warning'); return; }

          try {
            await api('/teacher/absences/batch', { method: 'POST', body: { absences } });
            toast(`${absences.length} absence(s) enregistrÃ©e(s)`, 'success');
            // reset checkboxes
            cont.querySelectorAll('.ae-student, .ae-justified').forEach(c => { c.checked = false; });
            document.getElementById('ae-all').checked = false;
          } catch (err) { toast(err.message, 'error'); }
        };
      } catch (err) { toast(err.message, 'error'); }
    };
  } catch (err) { toast(err.message, 'error'); }
}

// ================================================================
//  TEACHER â€” MY CLASSES
// ================================================================
async function renderMyClasses(app) {
  try {
    const classes = await api('/teacher/my-classes');
    app.innerHTML = `
    <div class="page-header"><h1>Mes classes & Ã©lÃ¨ves</h1></div>
    ${!classes.length ? '<div class="empty-state"><p>Aucune classe assignÃ©e</p></div>' :
      classes.map(c => `
      <div class="card" style="margin-bottom:1rem">
        <div class="card-header">
          <h2>${esc(c.name)} <span class="badge badge-gray">${esc(c.level)}</span></h2>
          <button class="btn btn-sm btn-primary load-students" data-id="${c.id}">Voir les Ã©lÃ¨ves</button>
        </div>
        <div id="students-${c.id}"></div>
      </div>`).join('')}`;

    app.querySelectorAll('.load-students').forEach(b => b.onclick = async () => {
      const cid = b.dataset.id;
      const cont = document.getElementById(`students-${cid}`);
      try {
        const students = await api(`/teacher/students/${cid}`);
        if (!students.length) { cont.innerHTML = '<div class="empty-state"><p>Aucun Ã©lÃ¨ve</p></div>'; return; }
        cont.innerHTML = `<div class="table-wrapper"><table>
          <thead><tr><th>Nom</th><th>PrÃ©nom</th><th>Email</th><th>Actions</th></tr></thead>
          <tbody>${students.map(s => `<tr>
            <td>${esc(s.last_name)}</td><td>${esc(s.first_name)}</td><td>${esc(s.email)}</td>
            <td><button class="btn btn-sm btn-outline view-avg" data-sid="${s.id}" data-sname="${esc(s.first_name)} ${esc(s.last_name)}">Moyennes</button></td>
          </tr>`).join('')}</tbody>
        </table></div>`;
        cont.querySelectorAll('.view-avg').forEach(ab => ab.onclick = async () => {
          try {
            const avg = await api(`/teacher/averages/${ab.dataset.sid}`);
            const subjs = avg.subjects || [];
            openModal(`Moyennes â€” ${ab.dataset.sname}`, `
              ${subjs.length ? `<table style="width:100%">
                <thead><tr><th>MatiÃ¨re</th><th>Moyenne</th></tr></thead>
                <tbody>${subjs.map(s => `<tr><td>${esc(s.subject_name)}</td><td><strong>${s.average.toFixed(2)}</strong>/20</td></tr>`).join('')}</tbody>
              </table>
              <p style="margin-top:1rem;font-weight:600">Moyenne gÃ©nÃ©rale : ${avg.general_average != null ? avg.general_average.toFixed(2) : 'â€”'}/20</p>` :
              '<p>Aucune note</p>'}`);
          } catch (err) { toast(err.message, 'error'); }
        });
      } catch (err) { toast(err.message, 'error'); }
    });
  } catch (err) { toast(err.message, 'error'); }
}

// ================================================================
//  STUDENT â€” GRADES
// ================================================================
async function renderStudentGrades(app) {
