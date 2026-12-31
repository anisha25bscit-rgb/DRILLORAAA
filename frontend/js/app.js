const state = {
  token: localStorage.getItem('drillora_token') || sessionStorage.getItem('drillora_token') || '',
  user: JSON.parse(localStorage.getItem('drillora_user') || sessionStorage.getItem('drillora_user') || 'null'),
  view: 'dashboard',
};

const API_BASE = '/api';

const VIEW_META = {
  dashboard: { title: 'Overview', subtitle: 'Real-time disaster intelligence and relief operations' },
  search: { title: 'Search Drillora', subtitle: 'Quickly find disaster guides, safety tips & helplines' },
  incidents: { title: 'Incidents', subtitle: 'Report, track, filter, and dispatch emergency incidents' },
  categories: { title: 'Disaster Categories', subtitle: 'Colourful preparedness guides for major hazards' },
  'flood-guide': { title: 'Flood Safety Guide', subtitle: 'Before, During & After safety instructions backed by MongoDB' },
  'quake-guide': { title: 'Earthquake Safety Guide', subtitle: 'Drop, Cover, Hold On & interactive readiness checklist' },
  'fire-guide': { title: 'Fire Safety Guide', subtitle: 'Prevention tips, P.A.S.S. method & evacuation procedures' },
  'cyclone-guide': { title: 'Cyclone Safety Guide', subtitle: 'Warning signs, alert stages & coastal evacuation guidelines' },
  drills: { title: 'Disaster Drill Planner', subtitle: 'Schedule mock drills, locations, dates & participants' },
  training: { title: 'Drill Instructions', subtitle: 'Step-by-step interactive training with progress tracking' },
  checklist: { title: 'Safety Checklist', subtitle: 'Track your emergency supplies, first-aid kit, water & flashlights' },
  activity: { title: 'Activity Tracker', subtitle: 'Upcoming, ongoing, and completed drills with history' },
  admin: { title: 'Admin Dashboard', subtitle: 'Manage users, incidents, drills, shelters & emergency alerts' },
  reports: { title: 'Progress Report', subtitle: 'Charts, statistics, completed checklists & performance tracking' },
  community: { title: 'Community', subtitle: 'Join groups, share safety updates & participate together' },
  quiz: { title: 'Safety Quiz', subtitle: 'Test your disaster awareness & save scores to MongoDB' },
  shelters: { title: 'Shelters & Relief', subtitle: 'Monitor emergency shelters, hospitals, and supply hubs' },
  alerts: { title: 'Public Alerts', subtitle: 'Issue and manage live safety warnings and advisories' },
  guide: { title: 'Emergency Contacts', subtitle: 'Clickable phone numbers for ambulance, police, fire & hospitals' },
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.token && !path.startsWith('/auth/')) {
      logout();
    }
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

function setAuth(token, user, remember = true) {
  state.token = token;
  state.user = user;
  localStorage.removeItem('drillora_token');
  localStorage.removeItem('drillora_user');
  sessionStorage.removeItem('drillora_token');
  sessionStorage.removeItem('drillora_user');
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem('drillora_token', token);
  storage.setItem('drillora_user', JSON.stringify(user));
  renderShell();
}

function openAuthScreen(tab = 'login') {
  $('landing-page').classList.add('hidden');
  $('app-shell').classList.add('hidden');
  $('auth-screen').classList.remove('hidden');
  const isLogin = tab === 'login';
  document.querySelectorAll('.auth-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  $('login-form').classList.toggle('hidden', !isLogin);
  $('register-form').classList.toggle('hidden', isLogin);
  $('auth-error').classList.add('hidden');
}

function showLandingPage() {
  $('auth-screen').classList.add('hidden');
  $('app-shell').classList.add('hidden');
  $('landing-page').classList.remove('hidden');
}

function logout() {
  state.token = '';
  state.user = null;
  localStorage.removeItem('drillora_token');
  localStorage.removeItem('drillora_user');
  sessionStorage.removeItem('drillora_token');
  sessionStorage.removeItem('drillora_user');
  showLandingPage();
}

async function checkHealth() {
  const pill = $('db-status-pill');
  try {
    const data = await fetch(`${API_BASE}/health`).then((r) => r.json());
    const connected = data.database === 'connected';
    pill.className = `db-pill ${connected ? 'connected' : 'disconnected'}`;
    pill.querySelector('span:last-child').textContent = connected
      ? 'MongoDB Connected'
      : `DB: ${data.database}`;
  } catch {
    pill.className = 'db-pill disconnected';
    pill.querySelector('span:last-child').textContent = 'API Offline';
  }
}

function switchView(viewName) {
  state.view = viewName;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `view-${viewName}`);
  });
  const meta = VIEW_META[viewName] || VIEW_META.dashboard;
  $('page-title').textContent = meta.title;
  $('page-subtitle').textContent = meta.subtitle;
  loadCurrentView();
}

async function loadCurrentView() {
  if (!state.token) return;
  try {
    if (state.view === 'dashboard') await loadDashboard();
    else if (state.view === 'search') renderGlobalSearch();
    else if (state.view === 'incidents') await loadIncidents();
    else if (state.view === 'shelters') await loadShelters();
    else if (state.view === 'alerts') await loadAlerts();
    else if (state.view === 'flood-guide') await loadFloodGuide();
    else if (state.view === 'quake-guide') renderQuakeGuide();
    else if (state.view === 'drills') await loadDrills();
    else if (state.view === 'training') renderTrainingSteps();
    else if (state.view === 'checklist') renderSafetyChecklist();
    else if (state.view === 'activity') await loadActivityTracker();
    else if (state.view === 'admin') await loadAdminPanel();
    else if (state.view === 'reports') await loadProgressReport();
    else if (state.view === 'community') renderCommunity();
    else if (state.view === 'quiz') await loadQuizPage();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadDashboard() {
  const data = await api('/dashboard/stats');
  const s = data.stats;

  $('kpi-grid').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Active Incidents</div>
      <div class="kpi-value">${s.activeIncidents}</div>
      <div class="kpi-meta">${s.criticalIncidents} critical • ${s.resolvedIncidents} resolved</div>
      <div class="progress-track"><div class="progress-fill" style="width:${s.resolutionRate ?? 0}%"></div></div>
      <div class="kpi-meta">${s.resolutionRate ?? 0}% resolution rate</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">People Affected</div>
      <div class="kpi-value">${s.totalAffected.toLocaleString()}</div>
      <div class="kpi-meta">Across ${s.totalIncidents} total reports</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Shelter Utilization</div>
      <div class="kpi-value">${s.shelterUtilization ?? 0}%</div>
      <div class="progress-track"><div class="progress-fill ${(s.shelterUtilization ?? 0) >= 85 ? 'danger' : (s.shelterUtilization ?? 0) >= 70 ? 'warn' : ''}" style="width:${Math.min(100, s.shelterUtilization ?? 0)}%"></div></div>
      <div class="kpi-meta">${s.availableBeds.toLocaleString()} beds open • ${s.openShelters}/${s.totalShelters} open</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Active Alerts</div>
      <div class="kpi-value">${s.activeAlerts}</div>
      <div class="kpi-meta">Live public advisories</div>
    </div>
  `;

  // Disaster Categories (connected to backend byType counts)
  const categories = ['flood', 'fire', 'earthquake', 'cyclone', 'landslide', 'medical'];
  $('category-grid').innerHTML = categories
    .map(
      (cat) => `
      <button type="button" class="category-tile" onclick="filterByCategory('${cat}')">
        <span>${cat}</span>
        <strong>${(data.byType && data.byType[cat]) || 0}</strong>
      </button>`
    )
    .join('');

  // Upcoming Drills (from backend)
  $('upcoming-drills-list').innerHTML = (data.upcomingDrills || []).length
    ? data.upcomingDrills
        .map(
          (d) => `
      <div class="item-card">
        <div class="item-top">
          <div class="item-title" style="font-size:0.88rem">${escapeHtml(d.title)}</div>
          <span class="badge badge-info">${escapeHtml(d.status)}</span>
        </div>
        <div class="muted" style="font-size:0.8rem">${escapeHtml(d.date)}</div>
        <div class="muted" style="font-size:0.78rem">${escapeHtml(d.location)}</div>
      </div>`
        )
        .join('')
    : '<div class="empty-state">No upcoming drills scheduled.</div>';

  const banner = $('top-alert-banner');
  const criticalAlert = (data.activeAlertList || []).find((a) => a.severity === 'critical');
  if (criticalAlert) {
    banner.innerHTML = `<span><strong>${escapeHtml(criticalAlert.title)}:</strong> ${escapeHtml(criticalAlert.message)}</span><button class="btn btn-sm btn-secondary" onclick="switchView('alerts')">View Alerts</button>`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }

  $('recent-incidents-list').innerHTML = data.recentIncidents.length
    ? data.recentIncidents
        .map(
          (i) => `
      <div class="item-card">
        <div class="item-top">
          <div class="item-title">${escapeHtml(i.title)}</div>
          <div class="badges">
            <span class="badge badge-${i.severity}">${i.severity}</span>
            <span class="badge badge-neutral">${i.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div class="muted">${escapeHtml(i.description)}</div>
        <div class="item-meta">
          <span>${escapeHtml(i.location)}</span>
          <span>Type: ${escapeHtml(i.type)}</span>
          <span>${formatDate(i.createdAt)}</span>
        </div>
      </div>`
        )
        .join('')
    : '<div class="empty-state">No incidents reported yet. Click "+ Report Incident" to add one.</div>';

  const total = Math.max(1, s.totalIncidents);
  const colors = { critical: '#ef4444', high: '#f59e0b', medium: '#3b82f6', low: '#10b981' };
  $('severity-chart').innerHTML = ['critical', 'high', 'medium', 'low']
    .map((level) => {
      const count = data.bySeverity[level] || 0;
      const pct = Math.round((count / total) * 100);
      return `
      <div class="bar-row">
        <span style="text-transform:capitalize;color:#cbd5e1">${level}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${colors[level]}"></div></div>
        <strong style="text-align:right">${count}</strong>
      </div>`;
    })
    .join('');

  $('dashboard-alerts-list').innerHTML = data.activeAlertList.length
    ? data.activeAlertList
        .map(
          (a) => `
      <div class="item-card">
        <div class="item-top">
          <div class="item-title">${escapeHtml(a.title)}</div>
          <span class="badge badge-${a.severity}">${a.severity}</span>
        </div>
        <div class="muted">${escapeHtml(a.area)}</div>
      </div>`
        )
        .join('')
    : '<div class="empty-state">No active alerts.</div>';
}

async function loadIncidents() {
  const params = new URLSearchParams();
  const q = $('incident-search').value.trim();
  if (q) params.set('q', q);
  params.set('type', $('filter-type').value);
  params.set('severity', $('filter-severity').value);
  params.set('status', $('filter-status').value);

  const data = await api(`/incidents?${params.toString()}`);
  $('incidents-list').innerHTML = data.incidents.length
    ? data.incidents
        .map(
          (i) => `
      <div class="card">
        <div class="item-top">
          <div class="item-title">${escapeHtml(i.title)}</div>
          <span class="badge badge-${i.severity}">${i.severity}</span>
        </div>
        <div class="muted" style="margin:6px 0">${escapeHtml(i.description)}</div>
        <div class="item-meta">
          <span><strong>Location:</strong> ${escapeHtml(i.location)}</span>
          <span><strong>Type:</strong> ${escapeHtml(i.type)}</span>
          <span><strong>Affected:</strong> ${i.peopleAffected || 0}</span>
          <span><strong>By:</strong> ${escapeHtml(i.reporterName || 'Unknown')}</span>
        </div>
        <div class="card-actions">
          <select class="btn-sm" style="width:auto" onchange="updateIncidentStatus('${i._id}', this.value)">
            ${['reported', 'dispatched', 'in_progress', 'resolved']
              .map((st) => `<option value="${st}" ${i.status === st ? 'selected' : ''}>${st.replace('_', ' ')}</option>`)
              .join('')}
          </select>
          <button class="btn btn-sm btn-danger" onclick="deleteIncident('${i._id}')">Delete</button>
        </div>
      </div>`
        )
        .join('')
    : '<div class="card empty-state" style="grid-column:1/-1">No incidents match your filters.</div>';
}

async function updateIncidentStatus(id, status) {
  try {
    await api(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast('Incident status updated');
    if (state.view === 'dashboard') loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteIncident(id) {
  if (!confirm('Delete this incident report?')) return;
  try {
    await api(`/incidents/${id}`, { method: 'DELETE' });
    toast('Incident deleted');
    loadIncidents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadShelters() {
  const data = await api('/shelters');
  $('shelters-grid').innerHTML = data.shelters.length
    ? data.shelters
        .map((s) => {
          const pct = s.capacity ? Math.min(100, Math.round((s.occupancy / s.capacity) * 100)) : 0;
          const barClass = pct >= 95 ? 'danger' : pct >= 80 ? 'warn' : '';
          return `
      <div class="card">
        <div class="item-top">
          <div>
            <div class="item-title">${escapeHtml(s.name)}</div>
            <div class="muted" style="font-size:0.8rem">${escapeHtml(s.type.replace('_', ' '))}</div>
          </div>
          <span class="badge badge-${s.status}">${s.status.replace('_', ' ')}</span>
        </div>
        <div class="muted" style="margin-top:6px">${escapeHtml(s.address)}</div>
        <div class="progress-track"><div class="progress-fill ${barClass}" style="width:${pct}%"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:#cbd5e1">
          <span>Occupancy: <strong>${s.occupancy} / ${s.capacity}</strong></span>
          <span>${pct}% full</span>
        </div>
        <div class="item-meta">
          <span>${escapeHtml(s.contactPhone || 'No phone')}</span>
        </div>
        <div class="badges" style="margin-top:10px">
          ${(s.amenities || []).map((a) => `<span class="badge badge-neutral">${escapeHtml(a)}</span>`).join('')}
        </div>
        <div class="card-actions">
          <button class="btn btn-sm btn-secondary" onclick="adjustOccupancy('${s._id}', ${s.occupancy - 10})">-10</button>
          <button class="btn btn-sm btn-secondary" onclick="adjustOccupancy('${s._id}', ${s.occupancy + 10})">+10</button>
        </div>
      </div>`;
        })
        .join('')
    : '<div class="card empty-state" style="grid-column:1/-1">No shelters added yet.</div>';
}

async function adjustOccupancy(id, occupancy) {
  try {
    await api(`/shelters/${id}`, { method: 'PATCH', body: JSON.stringify({ occupancy: Math.max(0, occupancy) }) });
    toast('Shelter occupancy updated');
    loadShelters();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadAlerts() {
  const data = await api('/alerts');
  $('alerts-list').innerHTML = data.alerts.length
    ? data.alerts
        .map(
          (a) => `
      <div class="card alert-card sev-${a.severity} ${a.active ? '' : 'resolved'}">
        <div class="item-top">
          <div>
            <div class="item-title">${escapeHtml(a.title)}</div>
            <div class="muted" style="margin-top:4px">${escapeHtml(a.message)}</div>
          </div>
          <div class="badges">
            <span class="badge badge-${a.severity}">${a.severity}</span>
            <span class="badge ${a.active ? 'badge-critical' : 'badge-neutral'}">${a.active ? 'Live' : 'Resolved'}</span>
          </div>
        </div>
        <div class="item-meta">
          <span><strong>Area:</strong> ${escapeHtml(a.area)}</span>
          <span><strong>Issued by:</strong> ${escapeHtml(a.issuerName || 'Command')}</span>
          <span>${formatDate(a.createdAt)}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-sm btn-secondary" onclick="toggleAlert('${a._id}')">
            ${a.active ? 'Mark Resolved' : 'Reactivate'}
          </button>
          <button class="btn btn-sm btn-danger" onclick="deleteAlert('${a._id}')">Delete</button>
        </div>
      </div>`
        )
        .join('')
    : '<div class="card empty-state">No alerts issued yet.</div>';
}

async function deleteAlert(id) {
  if (!confirm('Delete this alert broadcast?')) return;
  try {
    await api(`/alerts/${id}`, { method: 'DELETE' });
    toast('Alert deleted');
    loadAlerts();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadFloodGuide() {
  const data = await api('/safety-tips?category=flood');
  const tips = data.tips || [];
  ['before', 'during', 'after'].forEach((phase) => {
    const items = tips.filter((t) => t.phase === phase);
    $(`flood-tips-${phase}`).innerHTML = items.length
      ? items
          .map(
            (t) => `
        <div class="item-card">
          <div class="item-top">
            <div class="item-title" style="font-size:0.9rem">${escapeHtml(t.title)}</div>
            <span class="badge ${t.priority === 'essential' ? 'badge-critical' : 'badge-info'}">${escapeHtml(t.priority)}</span>
          </div>
          <div class="muted" style="font-size:0.84rem">${escapeHtml(t.instruction)}</div>
          <div class="card-actions" style="margin-top:8px">
            <button class="btn btn-sm btn-danger" onclick="deleteFloodTip('${t._id}')">Remove</button>
          </div>
        </div>`
          )
          .join('')
      : '<div class="empty-state">No tips added for this phase yet.</div>';
  });
}

async function deleteFloodTip(id) {
  if (!confirm('Remove this safety tip?')) return;
  try {
    await api(`/safety-tips/${id}`, { method: 'DELETE' });
    toast('Safety tip removed');
    loadFloodGuide();
  } catch (err) {
    toast(err.message, 'error');
  }
}

const QUAKE_TASKS = {
  before: [
    'Secure heavy bookshelves, mirrors, and appliances to wall studs.',
    'Identify a safe Drop-Cover-Hold spot under sturdy furniture in every room.',
    'Prepare an emergency kit with water, whistle, shoes, and a flashlight by your bed.',
    'Learn how to shut off your home gas, water, and electricity mains.',
  ],
  during: [
    'Stay indoors until shaking stops — do not run outside during heavy tremors.',
    'Drop, Cover, and Hold On under a sturdy desk or against an interior wall.',
    'Never use elevators; stay away from windows, hanging lights, and glass.',
    'If outdoors, move to an open area clear of buildings, trees, and power lines.',
  ],
  after: [
    'Check yourself and others for injuries and provide basic first aid if trained.',
    'Inspect for gas smells or damaged wiring; leave immediately if you smell gas.',
    'Wear sturdy shoes to protect feet from broken glass and debris.',
    'Stay alert for aftershocks and tune in to official emergency broadcasts.',
  ],
};

let activeQuakeTab = 'before';
let quakeChecked = JSON.parse(localStorage.getItem('drillora_quake_checks') || '{}');

function renderQuakeGuide() {
  const allKeys = Object.entries(QUAKE_TASKS).flatMap(([phase, items]) =>
    items.map((_, idx) => `${phase}-${idx}`)
  );
  const doneCount = allKeys.filter((k) => quakeChecked[k]).length;
  const pct = Math.round((doneCount / allKeys.length) * 100);
  $('quake-progress-label').textContent = `${pct}% Ready (${doneCount}/${allKeys.length})`;
  $('quake-progress-fill').style.width = `${pct}%`;

  const items = QUAKE_TASKS[activeQuakeTab] || [];
  $('quake-checklist').innerHTML = items
    .map((text, idx) => {
      const key = `${activeQuakeTab}-${idx}`;
      const checked = !!quakeChecked[key];
      return `
      <label class="quake-check-item ${checked ? 'done' : ''}">
        <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleQuakeCheck('${key}')" />
        <span>${escapeHtml(text)}</span>
      </label>`;
    })
    .join('');
}

function toggleQuakeCheck(key) {
  quakeChecked[key] = !quakeChecked[key];
  localStorage.setItem('drillora_quake_checks', JSON.stringify(quakeChecked));
  renderQuakeGuide();
}

async function loadDrills() {
  const data = await api('/drills');
  const drills = data.drills || [];
  $('drills-grid').innerHTML = drills.length
    ? drills
        .map(
          (d) => `
      <div class="card">
        <div class="item-top">
          <div>
            <div class="item-title">${escapeHtml(d.title)}</div>
            <div class="muted" style="font-size:0.8rem;text-transform:capitalize">${escapeHtml(d.type)} drill</div>
          </div>
          <span class="badge ${d.status === 'completed' ? 'badge-resolved' : d.status === 'cancelled' ? 'badge-critical' : 'badge-info'}">${escapeHtml(d.status.replace('_', ' '))}</span>
        </div>
        <div class="item-meta">
          <span><strong>Date:</strong> ${escapeHtml(d.date)} ${escapeHtml(d.time || '')}</span>
          <span><strong>Location:</strong> ${escapeHtml(d.location)}</span>
          <span><strong>Participants:</strong> ${d.participants}</span>
          <span><strong>By:</strong> ${escapeHtml(d.organizerName || 'Coordinator')}</span>
        </div>
        ${d.notes ? `<div class="muted" style="margin-top:8px;font-size:0.84rem">${escapeHtml(d.notes)}</div>` : ''}
        <div class="card-actions">
          <select class="btn-sm" style="width:auto" onchange="updateDrillStatus('${d._id}', this.value)">
            ${['scheduled', 'in_progress', 'completed', 'cancelled']
              .map((st) => `<option value="${st}" ${d.status === st ? 'selected' : ''}>${st.replace('_', ' ')}</option>`)
              .join('')}
          </select>
          <button class="btn btn-sm btn-danger" onclick="deleteDrill('${d._id}')">Delete</button>
        </div>
      </div>`
        )
        .join('')
    : '<div class="card empty-state" style="grid-column:1/-1">No drills scheduled yet. Click "+ Schedule Drill" to plan one.</div>';
}

async function updateDrillStatus(id, status) {
  try {
    await api(`/drills/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast('Drill status updated');
    loadDrills();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteDrill(id) {
  if (!confirm('Delete this scheduled drill?')) return;
  try {
    await api(`/drills/${id}`, { method: 'DELETE' });
    toast('Drill deleted');
    loadDrills();
  } catch (err) {
    toast(err.message, 'error');
  }
}

const TRAINING_STEPS = [
  { id: 'step-1', title: 'Sound the Alarm & Alert Others', detail: 'Activate the nearest manual alarm or notify your group calmly. Avoid panic and ensure everyone stops what they are doing.' },
  { id: 'step-2', title: 'Grab Your Emergency Go-Bag', detail: 'If immediately reachable and safe, take your IDs, phone, flashlight, water, and essential medications. Do not delay evacuation for belongings.' },
  { id: 'step-3', title: 'Follow the Primary Escape Route', detail: 'Stay low if smoke is present, use stairs instead of elevators, and move briskly toward the nearest marked exit.' },
  { id: 'step-4', title: 'Assemble & Perform Headcount', detail: 'Gather at the designated outdoor assembly point well clear of buildings and report any missing persons to the drill coordinator.' },
  { id: 'step-5', title: 'Wait for All-Clear & Debrief', detail: 'Do not re-enter the structure until authorized. Review response time and note improvements for the next scheduled drill.' },
];

let trainingDone = JSON.parse(localStorage.getItem('drillora_training_done') || '{}');

function renderTrainingSteps() {
  const doneCount = TRAINING_STEPS.filter((s) => trainingDone[s.id]).length;
  const pct = Math.round((doneCount / TRAINING_STEPS.length) * 100);
  $('training-progress-badge').textContent = `${doneCount} / ${TRAINING_STEPS.length} Completed (${pct}%)`;
  $('training-progress-fill').style.width = `${pct}%`;

  $('training-steps-list').innerHTML = TRAINING_STEPS.map((s, idx) => {
    const done = !!trainingDone[s.id];
    return `
    <div class="card training-card ${done ? 'completed' : ''}">
      <div class="training-num">${done ? '✓' : `0${idx + 1}`}</div>
      <div>
        <div class="item-title">${escapeHtml(s.title)}</div>
        <p class="muted" style="margin-top:4px;font-size:0.88rem">${escapeHtml(s.detail)}</p>
      </div>
      <button type="button" class="btn btn-sm ${done ? 'btn-secondary' : 'btn-primary'}" onclick="toggleTrainingStep('${s.id}')">
        ${done ? 'Completed ✓' : 'Mark Complete'}
      </button>
    </div>`;
  }).join('');
}

function toggleTrainingStep(id) {
  trainingDone[id] = !trainingDone[id];
  localStorage.setItem('drillora_training_done', JSON.stringify(trainingDone));
  renderTrainingSteps();
}

const SAFETY_KIT_CATEGORIES = [
  {
    id: 'supplies',
    title: 'Emergency Supplies',
    items: [
      { name: 'Emergency Whistle', desc: 'High-decibel whistle to signal rescue teams.', icon: '📯' },
      { name: 'Ponchos & Thermal Blankets', desc: 'Waterproof rain gear and heat-retaining foil blankets.', icon: '🧥' },
      { name: 'IDs & Contact Sheet', desc: 'Waterproof copies of IDs, insurance, and phone numbers.', icon: '📄' },
      { name: 'N95 Masks & Duct Tape', desc: 'Filters dust/smoke and seals damaged windows or gear.', icon: '😷' },
    ],
  },
  {
    id: 'firstaid',
    title: 'First-Aid Kit',
    items: [
      { name: 'Bandages & Sterile Gauze', desc: 'Assorted plasters, gauze pads, and medical tape.', icon: '🩹' },
      { name: 'Antiseptic & Burn Ointment', desc: 'Clean and protect minor cuts, scrapes, and burns.', icon: '🧴' },
      { name: '7-Day Medications', desc: 'Personal prescriptions and basic pain/fever relief.', icon: '💊' },
      { name: 'Scissors & Thermometer', desc: 'Compact first-aid shears, tweezers, and thermometer.', icon: '🩺' },
    ],
  },
  {
    id: 'water',
    title: 'Drinking Water & Food',
    items: [
      { name: 'Drinking Water (3L/person)', desc: 'Minimum 3-day supply per person for drinking & hygiene.', icon: '💧' },
      { name: 'Water Purifier Tablets', desc: 'Backup filtration or chlorination for safe water.', icon: '🧪' },
      { name: 'Non-Perishable Food', desc: 'Energy bars, dry rations, and canned meals.', icon: '🥫' },
      { name: 'Manual Can Opener', desc: 'Lightweight opener plus reusable cups and utensils.', icon: '🍽️' },
    ],
  },
  {
    id: 'power',
    title: 'Flashlights & Power',
    items: [
      { name: 'LED Flashlight + Batteries', desc: 'Bright beam torch with spare alkaline cells.', icon: '🔦' },
      { name: 'Power Bank & Cables', desc: 'Fully charged portable battery for mobile phones.', icon: '🔋' },
      { name: 'Battery / Crank Radio', desc: 'Receive official weather and evacuation updates offline.', icon: '📻' },
      { name: 'Waterproof Matches', desc: 'Sealed ignition kit for emergencies and signaling.', icon: '🔥' },
    ],
  },
];

let kitChecked = JSON.parse(localStorage.getItem('drillora_kit_checks') || '{}');
let activeKitCat = 'all';

function renderSafetyChecklist() {
  const allKeys = SAFETY_KIT_CATEGORIES.flatMap((c) => c.items.map((_, i) => `${c.id}-${i}`));
  const doneCount = allKeys.filter((k) => kitChecked[k]).length;
  const pct = Math.round((doneCount / allKeys.length) * 100);
  $('kit-progress-badge').textContent = `${pct}% Ready (${doneCount}/${allKeys.length})`;
  $('kit-progress-fill').style.width = `${pct}%`;

  const visibleCats = activeKitCat === 'all'
    ? SAFETY_KIT_CATEGORIES
    : SAFETY_KIT_CATEGORIES.filter((c) => c.id === activeKitCat);

  $('kit-categories-grid').innerHTML = visibleCats.map((cat) => {
    const catDone = cat.items.filter((_, i) => kitChecked[`${cat.id}-${i}`]).length;
    return `
    <div class="card">
      <div class="card-header">
        <h3>${escapeHtml(cat.title)}</h3>
        <span class="badge ${catDone === cat.items.length ? 'badge-low' : 'badge-neutral'}">${catDone}/${cat.items.length}</span>
      </div>
      <div class="list-stack compact">
        ${cat.items
          .map((item, i) => {
            const key = `${cat.id}-${i}`;
            const checked = !!kitChecked[key];
            return `
          <label class="kit-item-card ${checked ? 'done' : ''}">
            <span class="kit-item-icon" aria-hidden="true">${item.icon}</span>
            <div style="min-width:0">
              <strong style="display:block;font-size:0.9rem">${escapeHtml(item.name)}</strong>
              <span class="muted" style="font-size:0.78rem">${escapeHtml(item.desc)}</span>
            </div>
            <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleKitItem('${key}')" />
          </label>`;
          })
          .join('')}
      </div>
    </div>`;
  }).join('');
}

function toggleKitItem(key) {
  kitChecked[key] = !kitChecked[key];
  localStorage.setItem('drillora_kit_checks', JSON.stringify(kitChecked));
  renderSafetyChecklist();
}

const SEARCH_INDEX = [
  { title: 'Flood Safety Guide', type: 'Guide', target: 'flood-guide', keywords: 'flood monsoon rain water evacuate higher ground', desc: 'Before, During, and After flood instructions backed by MongoDB.' },
  { title: 'Earthquake Safety Guide', type: 'Guide', target: 'quake-guide', keywords: 'earthquake tremor drop cover hold aftershock', desc: 'Step-by-step Drop, Cover, and Hold On protocol with readiness checklist.' },
  { title: 'Fire Safety Guide', type: 'Guide', target: 'fire-guide', keywords: 'fire smoke extinguisher pass alarm evacuate 101', desc: 'Fire prevention tips, P.A.S.S. extinguisher method, and evacuation steps.' },
  { title: 'Cyclone Safety Guide', type: 'Guide', target: 'cyclone-guide', keywords: 'cyclone storm wind coastal surge alert watch', desc: 'Warning signs, alert stages, and coastal evacuation guidelines.' },
  { title: 'Landslide Hazard Info', type: 'Category', target: 'categories', keywords: 'landslide slope hill debris rock rain', desc: 'Learn warning signs and slope evacuation precautions.' },
  { title: 'Emergency Kit & Supplies', type: 'Checklist', target: 'checklist', keywords: 'kit water food flashlight first aid medicine mask whistle', desc: 'Interactive checklist for drinking water, first-aid, and flashlights.' },
  { title: 'Disaster Drill Planner', type: 'Tool', target: 'drills', keywords: 'drill schedule date location participants mock', desc: 'Schedule evacuation drills and manage participants in MongoDB.' },
  { title: 'Drill Training Instructions', type: 'Training', target: 'training', keywords: 'training instructions steps alarm headcount', desc: 'Interactive 5-step drill training with completion tracking.' },
  { title: 'Activity Tracker', type: 'Tracker', target: 'activity', keywords: 'activity history upcoming ongoing completed progress', desc: 'Monitor upcoming, ongoing, and completed drills with history.' },
  { title: 'Emergency Contacts (108 / 100 / 101 / 112)', type: 'Contacts', target: 'guide', keywords: 'phone call ambulance police fire hospital 108 100 101 112 1078', desc: 'One-tap clickable numbers for emergency services and hospitals.' },
];

function renderGlobalSearch() {
  const q = ($('global-search-input').value || '').trim().toLowerCase();
  const matches = q
    ? SEARCH_INDEX.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
    : SEARCH_INDEX;

  $('global-search-results').innerHTML = matches.length
    ? matches
        .map(
          (m) => `
      <div class="card">
        <div class="item-top">
          <div class="item-title">${escapeHtml(m.title)}</div>
          <span class="badge badge-info">${escapeHtml(m.type)}</span>
        </div>
        <p class="muted" style="margin:6px 0 12px;font-size:0.86rem">${escapeHtml(m.desc)}</p>
        <button type="button" class="btn btn-sm btn-secondary" onclick="switchView('${m.target}')">Open →</button>
      </div>`
        )
        .join('')
    : '<div class="card empty-state" style="grid-column:1/-1">No matching guides or safety tips found. Try another keyword.</div>';
}

async function loadActivityTracker() {
  const [drillsRes, incRes] = await Promise.all([
    api('/drills').catch(() => ({ drills: [] })),
    api('/incidents').catch(() => ({ incidents: [] })),
  ]);
  const drills = drillsRes.drills || [];
  const upcoming = drills.filter((d) => d.status === 'scheduled');
  const ongoing = drills.filter((d) => d.status === 'in_progress');
  const completed = drills.filter((d) => d.status === 'completed');
  const total = Math.max(1, drills.length);
  const compPct = drills.length ? Math.round((completed.length / total) * 100) : 0;

  $('activity-kpis').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Upcoming Drills</div>
      <div class="kpi-value">${upcoming.length}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${Math.round((upcoming.length / total) * 100)}%;background:#3b82f6"></div></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Ongoing Drills</div>
      <div class="kpi-value">${ongoing.length}</div>
      <div class="progress-track"><div class="progress-fill warn" style="width:${Math.round((ongoing.length / total) * 100)}%"></div></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Completed Drills</div>
      <div class="kpi-value">${completed.length}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${compPct}%"></div></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Drill Completion Rate</div>
      <div class="kpi-value">${compPct}%</div>
      <div class="kpi-meta">${drills.length} total scheduled drills</div>
    </div>
  `;

  $('act-up-count').textContent = upcoming.length;
  $('act-on-count').textContent = ongoing.length;
  $('act-done-count').textContent = completed.length;

  const renderGroup = (list, emptyText) =>
    list.length
      ? list
          .map(
            (d) => `
        <div class="item-card">
          <div class="item-title" style="font-size:0.9rem">${escapeHtml(d.title)}</div>
          <div class="muted" style="font-size:0.78rem;margin-top:4px">${escapeHtml(d.date)} • ${escapeHtml(d.location)}</div>
        </div>`
          )
          .join('')
      : `<div class="empty-state">${emptyText}</div>`;

  $('act-upcoming').innerHTML = renderGroup(upcoming, 'No upcoming drills.');
  $('act-ongoing').innerHTML = renderGroup(ongoing, 'No ongoing drills.');
  $('act-completed').innerHTML = renderGroup(completed, 'No completed drills yet.');

  const history = [
    ...drills.map((d) => ({
      title: `Drill: ${d.title}`,
      meta: `${d.status.replace('_', ' ')} • ${d.location}`,
      time: d.updatedAt || d.createdAt,
      badge: d.status === 'completed' ? 'badge-low' : 'badge-info',
      label: d.status.replace('_', ' '),
    })),
    ...(incRes.incidents || []).slice(0, 5).map((i) => ({
      title: `Incident: ${i.title}`,
      meta: `${i.type} • ${i.location}`,
      time: i.createdAt,
      badge: `badge-${i.severity}`,
      label: i.severity,
    })),
  ]
    .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
    .slice(0, 8);

  $('activity-history').innerHTML = history.length
    ? history
        .map(
          (h) => `
      <div class="item-card">
        <div class="item-top">
          <div class="item-title" style="font-size:0.9rem">${escapeHtml(h.title)}</div>
          <span class="badge ${h.badge}">${escapeHtml(h.label)}</span>
        </div>
        <div class="muted" style="font-size:0.78rem">${escapeHtml(h.meta)} • ${formatDate(h.time)}</div>
      </div>`
        )
        .join('')
    : '<div class="empty-state">No activity recorded yet.</div>';
}

async function loadAdminPanel() {
  const data = await api('/admin/overview');
  const c = data.counts || {};
  $('admin-kpis').innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Registered Users</div><div class="kpi-value">${c.users || 0}</div></div>
    <div class="kpi-card"><div class="kpi-label">Disaster Incidents</div><div class="kpi-value">${c.incidents || 0}</div></div>
    <div class="kpi-card"><div class="kpi-label">Scheduled Drills</div><div class="kpi-value">${c.drills || 0}</div></div>
    <div class="kpi-card"><div class="kpi-label">Alerts Broadcast</div><div class="kpi-value">${c.alerts || 0}</div></div>
  `;

  const users = data.users || [];
  $('admin-users-list').innerHTML = users.length
    ? users
        .map(
          (u) => `
      <div class="item-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <div class="item-title" style="font-size:0.92rem">${escapeHtml(u.name)}</div>
          <div class="muted" style="font-size:0.8rem">${escapeHtml(u.email)} ${u.phone ? `• ${escapeHtml(u.phone)}` : ''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <select class="btn-sm" style="width:auto" onchange="updateUserRole('${u._id}', this.value)">
            ${['citizen', 'responder', 'coordinator']
              .map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`)
              .join('')}
          </select>
          <button type="button" class="btn btn-sm btn-danger" onclick="deleteAdminUser('${u._id}')">Delete</button>
        </div>
      </div>`
        )
        .join('')
    : '<div class="empty-state">No users found in MongoDB.</div>';
}

async function updateUserRole(id, role) {
  try {
    await api(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
    toast('User role updated');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteAdminUser(id) {
  if (!confirm('Delete this user account?')) return;
  try {
    await api(`/admin/users/${id}`, { method: 'DELETE' });
    toast('User deleted');
    loadAdminPanel();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadProgressReport() {
  const drillsRes = await api('/drills').catch(() => ({ drills: [] }));
  const drills = drillsRes.drills || [];
  const totalParticipants = drills.reduce((s, d) => s + (d.participants || 0), 0);
  const completedDrills = drills.filter((d) => d.status === 'completed').length;
  const drillPct = drills.length ? Math.round((completedDrills / drills.length) * 100) : 0;

  const kitTotal = SAFETY_KIT_CATEGORIES.reduce((s, c) => s + c.items.length, 0);
  const kitDone = Object.values(kitChecked).filter(Boolean).length;
  const kitPct = kitTotal ? Math.round((kitDone / kitTotal) * 100) : 0;

  const quakeTotal = Object.values(QUAKE_TASKS).reduce((s, a) => s + a.length, 0);
  const quakeDone = Object.values(quakeChecked).filter(Boolean).length;
  const quakePct = quakeTotal ? Math.round((quakeDone / quakeTotal) * 100) : 0;

  const trainDone = TRAINING_STEPS.filter((s) => trainingDone[s.id]).length;
  const trainPct = Math.round((trainDone / TRAINING_STEPS.length) * 100);

  const overall = Math.round((kitPct + quakePct + trainPct + drillPct) / 4);
  const tier = overall >= 80 ? 'Preparedness Champion' : overall >= 50 ? 'Active Responder' : 'Getting Started';

  $('report-kpis').innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Overall Readiness</div><div class="kpi-value">${overall}%</div><div class="kpi-meta">${tier}</div></div>
    <div class="kpi-card"><div class="kpi-label">Checklists Completed</div><div class="kpi-value">${kitDone + quakeDone}/${kitTotal + quakeTotal}</div><div class="kpi-meta">Kit &amp; Earthquake prep</div></div>
    <div class="kpi-card"><div class="kpi-label">Drill Participants</div><div class="kpi-value">${totalParticipants}</div><div class="kpi-meta">Across ${drills.length} drills</div></div>
    <div class="kpi-card"><div class="kpi-label">Training Steps</div><div class="kpi-value">${trainDone}/${TRAINING_STEPS.length}</div><div class="kpi-meta">${trainPct}% completed</div></div>
  `;

  $('report-tier-badge').textContent = tier;
  $('report-bars').innerHTML = [
    { label: 'Safety Kit', pct: kitPct, color: '#10b981' },
    { label: 'Quake Prep', pct: quakePct, color: '#f59e0b' },
    { label: 'Training', pct: trainPct, color: '#3b82f6' },
    { label: 'Drills', pct: drillPct, color: '#f97316' },
  ]
    .map(
      (b) => `
      <div class="bar-row" style="grid-template-columns:96px 1fr 44px">
        <span style="color:#cbd5e1">${b.label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${b.pct}%;background:${b.color}"></div></div>
        <strong style="text-align:right">${b.pct}%</strong>
      </div>`
    )
    .join('');

  $('report-summary').innerHTML = `
    <div class="item-card"><div class="item-title">Safety Kit Checklist</div><div class="muted">${kitDone} of ${kitTotal} essential items packed (${kitPct}%).</div></div>
    <div class="item-card"><div class="item-title">Earthquake Readiness</div><div class="muted">${quakeDone} of ${quakeTotal} checklist steps completed (${quakePct}%).</div></div>
    <div class="item-card"><div class="item-title">Drill Training</div><div class="muted">${trainDone} of ${TRAINING_STEPS.length} training modules finished (${trainPct}%).</div></div>
    <div class="item-card"><div class="item-title">Scheduled Drills</div><div class="muted">${completedDrills} of ${drills.length} drills marked completed (${totalParticipants} total participants).</div></div>
  `;
}

const COMMUNITY_GROUPS = [
  { id: 'grp-flood', name: 'Flood Watch Volunteers', members: 142, desc: 'Monitor local rainfall, clogged drains, and safe evacuation routes.' },
  { id: 'grp-firstaid', name: 'First-Aid Response Circle', members: 96, desc: 'Share medical preparedness tips and organize basic first-aid workshops.' },
  { id: 'grp-cyclone', name: 'Coastal Cyclone Readiness', members: 118, desc: 'Coordinate early storm prep and shelter check-ins along coastal belts.' },
  { id: 'grp-fire', name: 'Neighborhood Fire Wardens', members: 74, desc: 'Practice building evacuations and check extinguisher readiness.' },
];

let joinedGroups = JSON.parse(localStorage.getItem('drillora_joined_groups') || '{}');
let communityPosts = JSON.parse(localStorage.getItem('drillora_community_posts') || JSON.stringify([
  { id: 'p1', author: 'Priya Nair', group: 'Flood Watch', text: 'Reminder: Keep storm drains clear near Sector 4 before tonight’s heavy rain.', time: '2h ago', likes: 9 },
  { id: 'p2', author: 'Karthik Raj', group: 'First Aid', text: 'Fresh batch of ORS packets and bandages available at Central Community Hall.', time: '5h ago', likes: 14 },
]));

function renderCommunity() {
  $('community-groups-list').innerHTML = COMMUNITY_GROUPS.map((g) => {
    const joined = !!joinedGroups[g.id];
    return `
    <div class="item-card">
      <div class="item-top">
        <div>
          <div class="item-title" style="font-size:0.94rem">${escapeHtml(g.name)}</div>
          <div class="muted" style="font-size:0.8rem;margin-top:2px">${escapeHtml(g.desc)}</div>
        </div>
        <button type="button" class="btn btn-sm ${joined ? 'btn-secondary' : 'btn-primary'}" onclick="toggleCommunityGroup('${g.id}')">
          ${joined ? 'Joined ✓' : 'Join'}
        </button>
      </div>
      <div class="item-meta"><span>${g.members + (joined ? 1 : 0)} members</span></div>
    </div>`;
  }).join('');

  $('community-feed').innerHTML = communityPosts
    .map(
      (p) => `
    <div class="item-card">
      <div class="item-top">
        <strong style="font-size:0.88rem">${escapeHtml(p.author)}</strong>
        <span class="badge badge-info">${escapeHtml(p.group)}</span>
      </div>
      <div class="muted" style="font-size:0.86rem;margin:6px 0">${escapeHtml(p.text)}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;color:var(--muted)">
        <span>${escapeHtml(p.time)}</span>
        <button type="button" class="link-btn" onclick="likeCommunityPost('${p.id}')">Helpful (${p.likes || 0})</button>
      </div>
    </div>`
    )
    .join('');
}

function toggleCommunityGroup(id) {
  joinedGroups[id] = !joinedGroups[id];
  localStorage.setItem('drillora_joined_groups', JSON.stringify(joinedGroups));
  renderCommunity();
  toast(joinedGroups[id] ? 'Joined group!' : 'Left group');
}

function likeCommunityPost(id) {
  const post = communityPosts.find((p) => p.id === id);
  if (post) {
    post.likes = (post.likes || 0) + 1;
    localStorage.setItem('drillora_community_posts', JSON.stringify(communityPosts));
    renderCommunity();
  }
}

const QUIZ_QUESTIONS = [
  {
    q: 'What is the safest immediate action during an earthquake?',
    options: ['Run to the elevator', 'Drop, Cover, and Hold On', 'Stand near a window'],
    answer: 1,
  },
  {
    q: 'How deep does moving floodwater need to be to knock an adult down?',
    options: ['6 inches (15 cm)', '3 feet (90 cm)', '6 feet (180 cm)'],
    answer: 0,
  },
  {
    q: 'What does the "A" stand for in the P.A.S.S. fire extinguisher method?',
    options: ['Alert', 'Activate', 'Aim at the base of the fire'],
    answer: 2,
  },
  {
    q: 'Which number is the National Emergency Helpline in India?',
    options: ['112', '123', '911'],
    answer: 0,
  },
  {
    q: 'During a cyclone, when is it safe to go back outside?',
    options: ['As soon as wind briefly stops (the eye)', 'Only after the official all-clear', 'Right after it starts raining'],
    answer: 1,
  },
];

async function loadQuizPage() {
  $('quiz-result-badge').classList.add('hidden');
  $('quiz-form').innerHTML = QUIZ_QUESTIONS.map(
    (item, qi) => `
    <div class="item-card">
      <div class="item-title" style="margin-bottom:8px">${qi + 1}. ${escapeHtml(item.q)}</div>
      <div class="list-stack compact">
        ${item.options
          .map(
            (opt, oi) => `
          <label class="quake-check-item" style="padding:8px 12px">
            <input type="radio" name="quiz-q-${qi}" value="${oi}" style="margin-top:0" />
            <span>${escapeHtml(opt)}</span>
          </label>`
          )
          .join('')}
      </div>
    </div>`
  ).join('');

  try {
    const data = await api('/quiz/scores');
    const scores = data.scores || [];
    $('quiz-scores-list').innerHTML = scores.length
      ? scores
          .map(
            (s) => `
        <div class="item-card">
          <div class="item-top">
            <strong>${s.score} / ${s.total}</strong>
            <span class="badge ${s.percentage >= 80 ? 'badge-low' : s.percentage >= 60 ? 'badge-warning' : 'badge-critical'}">${s.percentage}%</span>
          </div>
          <div class="muted" style="font-size:0.78rem">${formatDate(s.createdAt)}</div>
        </div>`
          )
          .join('')
      : '<div class="empty-state">No quiz attempts saved yet.</div>';
  } catch {
    $('quiz-scores-list').innerHTML = '<div class="empty-state">Connect MongoDB to view saved scores.</div>';
  }
}

async function submitQuiz() {
  let score = 0;
  QUIZ_QUESTIONS.forEach((item, qi) => {
    const picked = document.querySelector(`input[name="quiz-q-${qi}"]:checked`);
    if (picked && Number(picked.value) === item.answer) score++;
  });
  const total = QUIZ_QUESTIONS.length;
  const pct = Math.round((score / total) * 100);
  $('quiz-result-badge').textContent = `Score: ${score}/${total} (${pct}%)`;
  $('quiz-result-badge').classList.remove('hidden');

  try {
    await api('/quiz/scores', { method: 'POST', body: JSON.stringify({ score, total }) });
    toast(`Score saved: ${score}/${total} (${pct}%)`);
    await loadQuizPage();
    $('quiz-result-badge').textContent = `Score: ${score}/${total} (${pct}%)`;
    $('quiz-result-badge').classList.remove('hidden');
  } catch (err) {
    toast(err.message, 'error');
  }
}

const I18N = {
  en: {
    dashboard: 'Overview',
    search: 'Search',
    incidents: 'Incidents',
    categories: 'Disaster Categories',
    'flood-guide': 'Flood Safety Guide',
    'quake-guide': 'Earthquake Guide',
    'fire-guide': 'Fire Safety Guide',
    'cyclone-guide': 'Cyclone Guide',
    drills: 'Drill Planner',
    training: 'Drill Instructions',
    checklist: 'Safety Checklist',
    activity: 'Activity Tracker',
    admin: 'Admin Panel',
    reports: 'Progress Report',
    community: 'Community',
    quiz: 'Safety Quiz',
    shelters: 'Shelters & Relief',
    alerts: 'Alerts',
    guide: 'Helplines & Guide',
    refresh: 'Refresh',
    reportBtn: '+ Report Incident',
  },
  ta: {
    dashboard: 'கண்ணோட்டம்',
    search: 'தேடல்',
    incidents: 'சம்பவங்கள்',
    categories: 'பேரிடர் வகைகள்',
    'flood-guide': 'வெள்ளப் பாதுகாப்பு',
    'quake-guide': 'நிலநடுக்கப் பாதுகாப்பு',
    'fire-guide': 'தீ பாதுகாப்பு',
    'cyclone-guide': 'புயல் பாதுகாப்பு',
    drills: 'ஒத்திகை திட்டம்',
    training: 'ஒத்திகை பயிற்சி',
    checklist: 'பாதுகாப்பு பட்டியல்',
    activity: 'செயல்பாட்டு கண்காணிப்பு',
    admin: 'நிர்வாக பலகை',
    reports: 'முன்னேற்ற அறிக்கை',
    community: 'சமூகம்',
    quiz: 'பாதுகாப்பு வினாடி வினா',
    shelters: 'முகாம்கள் & நிவாரணம்',
    alerts: 'எச்சரிக்கைகள்',
    guide: 'அவசர எண்கள்',
    refresh: 'புதுப்பி',
    reportBtn: '+ சம்பவம் பதிவு',
  },
};

let currentLang = localStorage.getItem('drillora_lang') || 'en';

function applyLanguage(lang, saveToServer = false) {
  currentLang = lang === 'ta' ? 'ta' : 'en';
  localStorage.setItem('drillora_lang', currentLang);
  document.documentElement.lang = currentLang;

  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  const dict = I18N[currentLang];
  document.querySelectorAll('.nav-item').forEach((btn) => {
    const label = btn.querySelector('span');
    if (label && dict[btn.dataset.view]) {
      label.textContent = dict[btn.dataset.view];
    }
  });

  if (dict[state.view]) {
    $('page-title').textContent = dict[state.view];
  }
  $('refresh-btn').textContent = dict.refresh;
  $('open-report-btn').textContent = dict.reportBtn;

  if (saveToServer && state.token) {
    api('/auth/language', {
      method: 'PATCH',
      body: JSON.stringify({ language: currentLang }),
    }).catch(() => {});
  }
}

async function toggleAlert(id) {
  try {
    await api(`/alerts/${id}/toggle`, { method: 'PATCH' });
    toast('Alert status updated');
    loadAlerts();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderShell() {
  $('landing-page').classList.add('hidden');
  $('auth-screen').classList.add('hidden');
  $('app-shell').classList.remove('hidden');
  if (state.user) {
    $('user-name').textContent = state.user.name;
    $('user-role').textContent = state.user.role;
    $('user-avatar').textContent = (state.user.name || 'U').charAt(0).toUpperCase();
  }
  checkHealth();
  switchView(state.view);
}

// Modal helpers
function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  // Landing page auth triggers
  document.querySelectorAll('[data-open-auth]').forEach((btn) => {
    btn.addEventListener('click', () => openAuthScreen(btn.dataset.openAuth));
  });
  $('back-to-home').addEventListener('click', showLandingPage);

  // Auth tabs
  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const isLogin = tab.dataset.tab === 'login';
      $('login-form').classList.toggle('hidden', !isLogin);
      $('register-form').classList.toggle('hidden', isLogin);
      $('auth-error').classList.add('hidden');
    });
  });

  $('fill-demo').addEventListener('click', () => {
    $('login-email').value = 'demo@drillora.org';
    $('login-password').value = 'password123';
    $('login-email').classList.remove('is-invalid');
    $('login-password').classList.remove('is-invalid');
    $('login-email-error').classList.add('hidden');
    $('login-password-error').classList.add('hidden');
  });

  // Toggle login password visibility
  $('toggle-login-password').addEventListener('click', () => {
    const pwd = $('login-password');
    const showing = pwd.type === 'text';
    pwd.type = showing ? 'password' : 'text';
    $('toggle-login-password').setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  });

  const validateLoginField = (id, errorId, validator) => {
    const input = $(id);
    const errEl = $(errorId);
    const msg = validator(input.value.trim());
    if (msg) {
      input.classList.add('is-invalid');
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
      return false;
    }
    input.classList.remove('is-invalid');
    errEl.classList.add('hidden');
    return true;
  };

  const emailCheck = (v) => (!v ? 'Email address is required.' : !/^\S+@\S+\.\S+$/.test(v) ? 'Please enter a valid email address.' : '');
  const passwordCheck = (v) => (!v ? 'Password is required.' : v.length < 6 ? 'Password must be at least 6 characters.' : '');

  $('login-email').addEventListener('input', () => validateLoginField('login-email', 'login-email-error', emailCheck));
  $('login-password').addEventListener('input', () => validateLoginField('login-password', 'login-password-error', passwordCheck));

  // Login
  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('auth-error').classList.add('hidden');

    const okEmail = validateLoginField('login-email', 'login-email-error', emailCheck);
    const okPwd = validateLoginField('login-password', 'login-password-error', passwordCheck);
    if (!okEmail || !okPwd) return;

    const btn = $('login-submit-btn');
    const label = btn.querySelector('span');
    btn.disabled = true;
    label.textContent = 'Signing in...';

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: $('login-email').value.trim(),
          password: $('login-password').value,
        }),
      });
      setAuth(data.token, data.user, $('remember-me').checked);
      toast(`Welcome back, ${data.user.name}!`);
    } catch (err) {
      $('auth-error').textContent = err.message;
      $('auth-error').classList.remove('hidden');
    } finally {
      btn.disabled = false;
      label.textContent = 'Sign In to Drillora';
    }
  });

  // Toggle registration password visibility
  $('toggle-reg-password').addEventListener('click', () => {
    const pwd = $('reg-password');
    const showing = pwd.type === 'text';
    pwd.type = showing ? 'password' : 'text';
    $('toggle-reg-password').setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  });

  const nameCheck = (v) => (!v ? 'Full name is required.' : v.length < 2 ? 'Name must be at least 2 characters.' : '');
  const phoneCheck = (v) => (!v ? 'Phone number is required.' : !/^[+\d\s()-]{7,20}$/.test(v) ? 'Enter a valid phone number.' : '');
  const confirmCheck = (v) => (!v ? 'Please confirm your password.' : v !== $('reg-password').value ? 'Passwords do not match.' : '');

  const updateStrength = (v) => {
    const fill = $('reg-strength-fill');
    let score = 0;
    if (v.length >= 6) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v)) score++;
    const colors = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981'];
    fill.style.width = `${score * 25}%`;
    fill.style.background = colors[Math.max(0, score - 1)] || 'transparent';
  };

  $('reg-name').addEventListener('input', () => validateLoginField('reg-name', 'reg-name-error', nameCheck));
  $('reg-email').addEventListener('input', () => validateLoginField('reg-email', 'reg-email-error', emailCheck));
  $('reg-phone').addEventListener('input', () => validateLoginField('reg-phone', 'reg-phone-error', phoneCheck));
  $('reg-password').addEventListener('input', () => {
    updateStrength($('reg-password').value);
    validateLoginField('reg-password', 'reg-password-error', passwordCheck);
    if ($('reg-confirm-password').value) {
      validateLoginField('reg-confirm-password', 'reg-confirm-error', confirmCheck);
    }
  });
  $('reg-confirm-password').addEventListener('input', () => validateLoginField('reg-confirm-password', 'reg-confirm-error', confirmCheck));

  // Register
  $('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('auth-error').classList.add('hidden');

    const okName = validateLoginField('reg-name', 'reg-name-error', nameCheck);
    const okEmail = validateLoginField('reg-email', 'reg-email-error', emailCheck);
    const okPhone = validateLoginField('reg-phone', 'reg-phone-error', phoneCheck);
    const okPwd = validateLoginField('reg-password', 'reg-password-error', passwordCheck);
    const okConfirm = validateLoginField('reg-confirm-password', 'reg-confirm-error', confirmCheck);
    if (!okName || !okEmail || !okPhone || !okPwd || !okConfirm) return;

    const btn = $('reg-submit-btn');
    const label = btn.querySelector('span');
    btn.disabled = true;
    label.textContent = 'Creating account...';

    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: $('reg-name').value.trim(),
          email: $('reg-email').value.trim(),
          role: $('reg-role').value,
          phone: $('reg-phone').value.trim(),
          location: $('reg-location').value.trim(),
          password: $('reg-password').value,
        }),
      });
      setAuth(data.token, data.user, true);
      toast('Account created successfully!');
    } catch (err) {
      $('auth-error').textContent = err.message;
      $('auth-error').classList.remove('hidden');
    } finally {
      btn.disabled = false;
      label.textContent = 'Create Account';
    }
  });

  // Navigation
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.goto));
  });

  $('logout-btn').addEventListener('click', logout);
  $('refresh-btn').addEventListener('click', () => {
    checkHealth();
    loadCurrentView();
    toast('Data refreshed');
  });

  // Modals
  $('open-report-btn').addEventListener('click', () => openModal('modal-incident'));
  $('open-shelter-btn').addEventListener('click', () => openModal('modal-shelter'));
  $('open-alert-btn').addEventListener('click', () => openModal('modal-alert'));
  $('open-tip-btn').addEventListener('click', () => openModal('modal-tip'));
  $('open-drill-btn').addEventListener('click', () => openModal('modal-drill'));
  $('reset-training-btn').addEventListener('click', () => {
    trainingDone = {};
    localStorage.setItem('drillora_training_done', JSON.stringify(trainingDone));
    renderTrainingSteps();
    toast('Training progress reset');
  });
  $('reset-kit-btn').addEventListener('click', () => {
    kitChecked = {};
    localStorage.setItem('drillora_kit_checks', JSON.stringify(kitChecked));
    renderSafetyChecklist();
    toast('Safety checklist reset');
  });

  document.querySelectorAll('[data-kit-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeKitCat = btn.dataset.kitCat;
      document.querySelectorAll('[data-kit-cat]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderSafetyChecklist();
    });
  });

  document.querySelectorAll('[data-qtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeQuakeTab = btn.dataset.qtab;
      document.querySelectorAll('[data-qtab]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderQuakeGuide();
    });
  });

  document.querySelectorAll('[data-pass]').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('[data-pass]').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
    });
  });
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  $('global-search-input').addEventListener('input', renderGlobalSearch);
  document.querySelectorAll('.search-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $('global-search-input').value = chip.dataset.q;
      renderGlobalSearch();
    });
  });

  // Filters
  ['incident-search', 'filter-type', 'filter-severity', 'filter-status'].forEach((id) => {
    $(id).addEventListener(id === 'incident-search' ? 'input' : 'change', () => loadIncidents());
  });

  // Create Incident
  $('incident-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/incidents', {
        method: 'POST',
        body: JSON.stringify({
          title: $('inc-title').value,
          type: $('inc-type').value,
          severity: $('inc-severity').value,
          location: $('inc-location').value,
          peopleAffected: Number($('inc-affected').value) || 0,
          description: $('inc-desc').value,
        }),
      });
      e.target.reset();
      closeModal('modal-incident');
      toast('Incident reported successfully');
      loadCurrentView();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Create Shelter
  $('shelter-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/shelters', {
        method: 'POST',
        body: JSON.stringify({
          name: $('sh-name').value,
          type: $('sh-type').value,
          address: $('sh-address').value,
          capacity: Number($('sh-capacity').value),
          occupancy: Number($('sh-occupancy').value) || 0,
          contactPhone: $('sh-phone').value,
          amenities: $('sh-amenities').value,
        }),
      });
      e.target.reset();
      closeModal('modal-shelter');
      toast('Shelter added successfully');
      loadShelters();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Create Alert
  $('alert-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/alerts', {
        method: 'POST',
        body: JSON.stringify({
          title: $('al-title').value,
          severity: $('al-severity').value,
          area: $('al-area').value,
          message: $('al-message').value,
        }),
      });
      e.target.reset();
      closeModal('modal-alert');
      toast('Alert broadcasted');
      loadAlerts();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Create Flood Safety Tip
  $('tip-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/safety-tips', {
        method: 'POST',
        body: JSON.stringify({
          category: 'flood',
          phase: $('tip-phase').value,
          priority: $('tip-priority').value,
          title: $('tip-title').value.trim(),
          instruction: $('tip-instruction').value.trim(),
        }),
      });
      e.target.reset();
      closeModal('modal-tip');
      toast('Safety tip saved');
      loadFloodGuide();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Schedule Drill
  $('drill-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/drills', {
        method: 'POST',
        body: JSON.stringify({
          title: $('dr-title').value.trim(),
          type: $('dr-type').value,
          date: $('dr-date').value,
          time: $('dr-time').value,
          location: $('dr-location').value.trim(),
          participants: Number($('dr-participants').value) || 25,
          notes: $('dr-notes').value.trim(),
        }),
      });
      e.target.reset();
      closeModal('modal-drill');
      toast('Disaster drill scheduled');
      loadDrills();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  $('community-post-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('comm-message').value.trim();
    if (!text) return;
    communityPosts.unshift({
      id: `p-${Date.now()}`,
      author: state.user ? state.user.name : 'Community Member',
      group: $('comm-group').value,
      text,
      time: 'Just now',
      likes: 0,
    });
    localStorage.setItem('drillora_community_posts', JSON.stringify(communityPosts));
    e.target.reset();
    renderCommunity();
    toast('Safety update posted!');
  });

  $('submit-quiz-btn').addEventListener('click', submitQuiz);
  $('retake-quiz-btn').addEventListener('click', loadQuizPage);

  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.dataset.lang, true);
      toast(btn.dataset.lang === 'ta' ? 'மொழி: தமிழ்' : 'Language: English');
    });
  });
  applyLanguage(currentLang, false);

  // Boot
  if (state.token && state.user) {
    renderShell();
  }
});

function filterByCategory(type) {
  $('filter-type').value = type;
  switchView('incidents');
}

window.switchView = switchView;
window.filterByCategory = filterByCategory;
window.updateIncidentStatus = updateIncidentStatus;
window.deleteIncident = deleteIncident;
window.adjustOccupancy = adjustOccupancy;
window.toggleAlert = toggleAlert;
window.deleteAlert = deleteAlert;
window.updateUserRole = updateUserRole;
window.deleteAdminUser = deleteAdminUser;
window.toggleCommunityGroup = toggleCommunityGroup;
window.likeCommunityPost = likeCommunityPost;
window.deleteFloodTip = deleteFloodTip;
window.toggleQuakeCheck = toggleQuakeCheck;
window.updateDrillStatus = updateDrillStatus;
window.deleteDrill = deleteDrill;
window.toggleTrainingStep = toggleTrainingStep;
window.toggleKitItem = toggleKitItem;
