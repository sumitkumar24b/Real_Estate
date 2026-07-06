// Configurable API Base URL. 
// Uses relative path ('') if served by the backend, or explicit localhost if using Live Server.
const API = window.location.port === '5500' ? 'http://localhost:3000' : '';
let token = localStorage.getItem('nv_token');
let currentUser = null;
let activeRole = localStorage.getItem('nv_role') || null;

// ── TEAM MODAL LOGIC ──
function openTeamModal() {
  const modal = document.getElementById('teamModal');
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeTeamModal() {
  const modal = document.getElementById('teamModal');
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

// ── IMAGES by type ──
const IMAGES = {
  flat: [
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&q=80',
    'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?w=600&q=80',
    'https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?w=600&q=80',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=600&q=80',
  ],
  house: [
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
    'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=600&q=80',
    'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&q=80',
  ],
  land: [
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&q=80',
    'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=600&q=80',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80',
  ]
};

function getPropImg(type, id) {
  const arr = IMAGES[type] || IMAGES.flat;
  return arr[id % arr.length];
}

// ── API HELPER ──
async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body)  opts.body = JSON.stringify(body);
  const r = await fetch(API + path, opts);
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}

// ── TOAST ──
function toast(msg, type='success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success: '✓', error: '✕', warning: '⚠' };
  el.innerHTML = `<span>${icons[type]||'ℹ'}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// ── MODAL ──
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ── FORMAT ──
function fmtPrice(v) {
  if (!v) return '—';
  v = parseFloat(v);
  if (v >= 1e7) return '₹' + (v/1e7).toFixed(2) + ' Cr';
  if (v >= 1e5) return '₹' + (v/1e5).toFixed(2) + ' L';
  return '₹' + v.toLocaleString('en-IN');
}

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

// ── AUTH ──
function showLogin() {
  document.getElementById('heroSection').style.display = 'none';
  document.getElementById('authSection').style.display = 'flex';
  document.getElementById('loginCard').style.display = 'block';
  document.getElementById('adminLoginCard').style.display = 'none';
  document.getElementById('registerCard').style.display = 'none';
}

function showAdminLogin() {
  document.getElementById('heroSection').style.display = 'none';
  document.getElementById('authSection').style.display = 'flex';
  document.getElementById('loginCard').style.display = 'none';
  document.getElementById('adminLoginCard').style.display = 'block';
  document.getElementById('registerCard').style.display = 'none';
}

function showRegister() {
  document.getElementById('heroSection').style.display = 'none';
  document.getElementById('authSection').style.display = 'flex';
  document.getElementById('loginCard').style.display = 'none';
  document.getElementById('adminLoginCard').style.display = 'none';
  document.getElementById('registerCard').style.display = 'block';
}

function goHome() {
  if (!token) {
    document.getElementById('heroSection').style.display = 'block';
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('dashSection').style.display = 'none';
    document.getElementById('mainTabs').style.display = 'none';
  }
}

function toggleRoleFields() {
  const r = document.getElementById('regRole').value;
  document.getElementById('clientFields').style.display = r === 'client' ? 'block' : 'none';
  document.getElementById('agentFields').style.display = r === 'agent' ? 'block' : 'none';
}

async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPass').value;
  if (!/.+@.+..+/i.test(email)) return toast('Please use a valid email address','error');
  if (!password) return toast('Enter your password','error');
  try {
    const d = await api('POST','/api/login', { email, password });
    token = d.token;
    localStorage.setItem('nv_token', token);
    currentUser = d.user;
    
    // Prevent admin from logging in via standard portal if they only have the admin role
    if (currentUser.roles.includes('admin') && currentUser.roles.length === 1) {
      logout();
      return toast('Administrators must use the Admin Portal to sign in.','error');
    }

    activeRole = currentUser.roles.find(r => r !== 'admin') || currentUser.roles[0];
    localStorage.setItem('nv_role', activeRole);
    
    const standardRoles = currentUser.roles.filter(r => r !== 'admin');
    if (standardRoles.length > 1) {
      showPostLoginRolePicker();
    } else {
      initDashboard();
    }
  } catch(e) { toast(e.message,'error'); }
}

async function doAdminLogin() {
  const email = document.getElementById('adminEmail').value.trim();
  const password = document.getElementById('adminPass').value;
  if (!email || !password) return toast('Enter email and password','error');
  try {
    const d = await api('POST','/api/login', { email, password, requested_role: 'admin' });
    token = d.token;
    localStorage.setItem('nv_token', token);
    currentUser = d.user;
    activeRole = 'admin';
    localStorage.setItem('nv_role', activeRole);
    initDashboard();
  } catch(e) { toast(e.message,'error'); }
}

function showPostLoginRolePicker() {
  const opts = document.getElementById('roleSwitchOptions');
  opts.innerHTML = currentUser.roles.map(r =>
    `<button class="btn ${r===activeRole?'btn-primary':'btn-outline'} btn-full"
     onclick="pickLoginRole('${r}')">${r.charAt(0).toUpperCase()+r.slice(1)} Dashboard</button>`
  ).join('');
  document.getElementById('authSection').style.display = 'none';
  openModal('roleSwitchModal');
}

function pickLoginRole(r) {
  activeRole = r;
  localStorage.setItem('nv_role', r);
  closeModal('roleSwitchModal');
  initDashboard();
}

async function doRegister() {
  const name     = document.getElementById('regName').value.trim();
  const phone    = document.getElementById('regPhone').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPass').value;
  const role     = document.getElementById('regRole').value;

  if (!name) return toast('Enter your name','error');
  if (/\d/.test(name)) return toast('Name cannot contain numbers', 'error');
  if (!/.+@.+..+/i.test(email)) return toast('Please use a valid email address','error');
  if (!/^\d{10}$/.test(phone)) return toast('Phone must be exactly 10 digits','error');
  if (password.length < 6) return toast('Password must be at least 6 characters','error');

  const body = { name, phone, email, password, role };
  if (role === 'client') {
    body.client_type = document.getElementById('regClientType').value || null;
    body.budget = document.getElementById('regBudget').value || null;
  }
  if (role === 'agent') {
    body.commission_rate = document.getElementById('regCommission').value || 5;
    body.joining_date = new Date().toISOString().slice(0,10);
  }
  try {
    await api('POST','/api/register',body);
    toast('Account created! Please sign in.');
    showLogin();
    document.getElementById('loginEmail').value = email;
  } catch(e) { toast(e.message,'error'); }
}

function logout() {
  token = null;
  currentUser = null;
  activeRole = null;
  localStorage.removeItem('nv_token');
  localStorage.removeItem('nv_role');
  document.getElementById('dashSection').style.display = 'none';
  document.getElementById('mainTabs').style.display = 'none';
  document.getElementById('userInfo').style.display = 'none';
  document.getElementById('authButtons').style.display = 'flex';
  document.getElementById('heroSection').style.display = 'block';
}

// ── ROLE SWITCH ──
function openRoleSwitch() {
  if (!currentUser || currentUser.roles.length <= 1) return;
  const opts = document.getElementById('roleSwitchOptions');
  opts.innerHTML = currentUser.roles.map(r =>
    `<button class="btn ${r===activeRole?'btn-primary':'btn-outline'} btn-full"
     onclick="switchRole('${r}')">${r.charAt(0).toUpperCase()+r.slice(1)} Dashboard</button>`
  ).join('');
  openModal('roleSwitchModal');
}

function switchRole(r) {
  activeRole = r;
  localStorage.setItem('nv_role', r);
  closeModal('roleSwitchModal');
  updateHeaderUI();
  setupTabs();
  showPage(getFirstTab());
}

function updateHeaderUI() {
  document.getElementById('navUserName').textContent = currentUser?.name || '';
  const rb = document.getElementById('roleBadge');
  if (currentUser && currentUser.roles.length > 1) {
    rb.textContent = `Switch Role (Current: ${activeRole.toUpperCase()}) ▾`;
    rb.style.cursor = 'pointer';
    rb.style.opacity = '1';
  } else {
    rb.textContent = (activeRole||'').toUpperCase();
    rb.style.cursor = 'default';
    rb.style.opacity = '0.9';
  }
}

// ── INIT DASHBOARD ──
async function initDashboard() {
  try {
    currentUser = await api('GET','/api/me');
    if (!activeRole || !currentUser.roles.includes(activeRole)) {
      activeRole = currentUser.roles[0];
      localStorage.setItem('nv_role', activeRole);
    }
  } catch {}

  document.getElementById('heroSection').style.display = 'none';
  document.getElementById('authSection').style.display = 'none';
  document.getElementById('dashSection').style.display = 'block';
  document.getElementById('mainTabs').style.display = 'block';
  document.getElementById('userInfo').style.display = 'flex';
  document.getElementById('authButtons').style.display = 'none';
  updateHeaderUI();

  await loadCities();
  setupTabs();
  showPage(getFirstTab());
}

// ── TABS ──
const ROLE_TABS = {
  client: [
    { id:'browse',          label:'🏠 Browse',           fn: loadBrowse },
    { id:'myvisits',        label:'📅 My Visits',        fn: loadMyVisits },
    { id:'mytransactions',  label:'💳 My Transactions',  fn: loadMyTransactions },
  ],
  agent: [
    { id:'mylistings',        label:'📋 My Listings',    fn: loadMyListings },
    { id:'unlisted',          label:'🏗 Unlisted Pool',  fn: loadUnlisted },
    { id:'visits-agent',      label:'👥 Visit Manager',  fn: loadAgentVisits },
    { id:'transactions-agent',label:'💰 Transactions',   fn: loadAgentTxn },
  ],
  owner: [
    { id:'portfolio',         label:'📊 Portfolio',      fn: loadPortfolio },
    { id:'register-property', label:'➕ Add Property',   fn: () => loadRegisterPropertyPage() },
    { id:'owner-performance', label:'📈 Performance',    fn: loadOwnerPerformance },
  ],
  admin: [
    { id:'admin-overview',    label:'🖥 Overview',       fn: loadAdminOverview },
    { id:'admin-users',       label:'👤 Users',          fn: loadAdminUsers },
    { id:'admin-properties',  label:'🏘 Properties',     fn: loadAdminProperties },
    { id:'admin-listings',    label:'📋 Listings',       fn: loadAdminListings },
  ],
};

let currentPageFn = null;

function setupTabs() {
  const tabs = ROLE_TABS[activeRole] || ROLE_TABS.client;
  const tabList = document.getElementById('tabList');
  tabList.innerHTML = tabs.map(t =>
    `<button class="tab" id="tab-${t.id}" onclick="showPage('${t.id}')">${t.label}</button>`
  ).join('');
}

function getFirstTab() {
  return (ROLE_TABS[activeRole]||ROLE_TABS.client)[0].id;
}

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  const el = document.getElementById('page-'+id);
  const tabEl = document.getElementById('tab-'+id);
  if (el) el.classList.add('active');
  if (tabEl) tabEl.classList.add('active');
  const tabs = ROLE_TABS[activeRole] || [];
  const tab = tabs.find(t => t.id === id);
  if (tab?.fn) tab.fn();
}

// ── CITIES / LOCALITIES ──
let citiesCache = [];
let localitiesCache = [];

async function loadCities() {
  citiesCache = await api('GET','/api/cities');
  localitiesCache = await api('GET','/api/localities');
  // Fill all city dropdowns
  ['f-city','rp-city','nl-city','ap-city','al-city'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = '<option value="">All Cities</option>' +
      citiesCache.map(c => `<option value="${c.city_id}">${c.name}, ${c.state}</option>`).join('');
  });
}

function filterLocalityDropdown(locId, cityId) {
  const city = document.getElementById(cityId)?.value;
  const locEl = document.getElementById(locId);
  if (!locEl) return;
  if (!city) { locEl.disabled = true; locEl.innerHTML = '<option value="">All Localities</option>'; return; }
  const locs = localitiesCache.filter(l => l.city_id == city);
  locEl.disabled = false;
  locEl.innerHTML = '<option value="">All Localities</option>' +
    locs.map(l => `<option value="${l.area_id}">${l.name} (${l.pincode})</option>`).join('');
}

// ── BROWSE ──
async function loadBrowse() {
  const city = document.getElementById('f-city')?.value || '';
  const locality = document.getElementById('f-locality')?.value || '';
  const type = document.getElementById('f-type')?.value || '';
  const listingType = document.getElementById('f-listing-type')?.value || '';
  const min = document.getElementById('f-min')?.value || '';
  const max = document.getElementById('f-max')?.value || '';

  let params = new URLSearchParams({ status: 'active' });
  if (city)    params.set('city_id', city);
  if (locality)params.set('area_id', locality);
  if (type)    params.set('type', type);
  if (listingType) params.set('listing_type', listingType);
  if (min)     params.set('min_price', min);
  if (max)     params.set('max_price', max);

  const listings = await api('GET', `/api/listings?${params}`);
  const grid = document.getElementById('browseGrid');
  if (!listings.length) { grid.innerHTML = '<div class="empty"><div class="empty-icon">🏠</div><p>No properties found. Try adjusting filters.</p></div>'; return; }
  grid.innerHTML = listings.map(l => `
    <div class="prop-card" onclick="openPropertyModal(${l.property_id},'${l.listing_date}',${l.listing_no})">
      <img class="prop-img" src="${getPropImg(l.property_type, l.property_id)}" alt="${l.property_type}" loading="lazy"/>
      <div class="prop-body">
        <span class="prop-type-badge badge-${l.property_type}">${l.property_type}</span>
        <span class="listing-badge lb-active" style="margin-left:6px;">${l.listing_type}</span>
        <div class="prop-addr">${l.address}</div>
        <div class="prop-loc">📍 ${l.locality}, ${l.city}</div>
        <div class="prop-price">${fmtPrice(l.expected_price)}<span class="prop-price-label"> ${l.listing_type==='rent'?'/ mo':''}</span></div>
        <div class="prop-meta">
          ${l.bedrooms ? `<span>🛏 ${l.bedrooms} BHK</span>` : ''}
          ${l.size_sqft ? `<span>📐 ${l.size_sqft} sqft</span>` : ''}
          <span>🏛 Agent: ${l.agent_name}</span>
        </div>
      </div>
      <div class="prop-card-footer">
        <button class="btn btn-emerald btn-sm" onclick="event.stopPropagation();scheduleVisit(${l.property_id})">📅 Schedule Visit</button>
        <button class="btn btn-outline btn-sm" onclick="event.stopPropagation();openPropertyModal(${l.property_id},'${l.listing_date}',${l.listing_no})">Details</button>
      </div>
    </div>
  `).join('');
}

// ── PROPERTY MODAL ──
async function openPropertyModal(pid, ldDate, ldNo) {
  openModal('propertyModal');
  const cont = document.getElementById('propertyModalContent');
  cont.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text3);">Loading…</div>';
  try {
    const listings = await api('GET', `/api/listings?property_id=${pid}`);
    const active = listings.find(l => l.listing_date === ldDate && l.listing_no == ldNo) || listings[0];
    if (!active) { cont.innerHTML = '<p>Property not found.</p>'; return; }
    const amenity = await api('GET', `/api/properties/${pid}/amenity`);
    const history = listings.filter(l => l.property_id == pid);

    cont.innerHTML = `
      <img src="${getPropImg(active.property_type, pid)}" style="width:100%;height:260px;object-fit:cover;border-radius:8px;margin-bottom:20px;"/>
      <span class="prop-type-badge badge-${active.property_type}">${active.property_type}</span>
      <span class="listing-badge lb-${active.status}" style="margin-left:8px;">${active.status}</span>
      <h2 style="font-size:1.5rem;color:var(--navy);margin:12px 0 4px;">${active.address}</h2>
      <p style="color:var(--text2);margin-bottom:16px;">📍 ${active.locality}, ${active.city}</p>
      <div style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:16px;">
        <div><div style="font-size:.8rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Price</div><div style="font-family:'Playfair Display',serif;font-size:1.6rem;color:var(--navy);font-weight:700;">${fmtPrice(active.expected_price)}</div></div>
        ${active.size_sqft?`<div><div style="font-size:.8rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Size</div><div style="font-size:1.1rem;font-weight:600;">${active.size_sqft} sqft</div></div>`:''}
        ${active.bedrooms?`<div><div style="font-size:.8rem;color:var(--text3);text-transform:uppercase;font-weight:600;">BHK</div><div style="font-size:1.1rem;font-weight:600;">${active.bedrooms}</div></div>`:''}
        ${active.built_year?`<div><div style="font-size:.8rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Built</div><div style="font-size:1.1rem;font-weight:600;">${active.built_year}</div></div>`:''}
      </div>
      <p style="font-size:.9rem;color:var(--text2);margin-bottom:4px;">🏛 Listed by: <strong>${active.agent_name}</strong> | Commission: ${active.commission_rate}%</p>
      <p style="font-size:.9rem;color:var(--text2);margin-bottom:16px;">📅 Available from: ${fmtDate(active.available_from)}${active.available_to?' to '+fmtDate(active.available_to):''}</p>
      ${Object.keys(amenity||{}).length>1?`
        <hr class="divider"/>
        <h4 style="color:var(--navy);margin-bottom:10px;">Amenities</h4>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
          ${Object.entries(amenity).filter(([k])=>k!=='property_id').map(([k,v])=>
            v!==null&&v!==''&&v!==false?`<span style="background:var(--surface2);padding:4px 12px;border-radius:20px;font-size:.83rem;color:var(--text);">${k.replace(/_/g,' ')}: ${v===true?'✓':v}</span>`:''
          ).join('')}
        </div>
      `:''}
      <hr class="divider"/>
      <h4 style="color:var(--navy);margin-bottom:12px;">📈 Price History</h4>
      <div class="price-timeline">
        ${history.map(l=>`
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-price">${fmtPrice(l.expected_price)}</div>
            <div class="timeline-date">${fmtDate(l.listing_date)} · #${l.listing_no}</div>
            <div class="timeline-status">${l.status} · ${l.listing_type}</div>
          </div>
        `).join('')}
      </div>
      ${activeRole==='client'&&active.status==='active'?`
        <div style="margin-top:20px;display:flex;gap:12px;flex-wrap:wrap;">
          <button class="btn btn-emerald" onclick="scheduleVisit(${pid})">📅 Schedule a Visit</button>
          <button class="btn btn-outline" id="contactAgentBtn-${pid}" onclick="openAgentModalById(${active.agent_id||0})" style="border-color:var(--navy);color:var(--navy);">📞 Contact Agent</button>
        </div>
      `:''}
    `;

    // Store agent data safely in JS — avoids broken onclick from special chars in names/emails
    window._agentCache = window._agentCache || {};
    window._agentCache[active.agent_id] = {
      name: active.agent_name || '',
      email: active.agent_email || '',
      phone: active.agent_phone || '',
      commission_rate: active.commission_rate || 0
    };
  } catch(e) { cont.innerHTML = `<p style="color:var(--red);">${e.message}</p>`; }
}

function openAgentModalById(agentId) {
  const a = (window._agentCache || {})[agentId];
  if (!a) { toast('Agent info not available','error'); return; }
  openAgentModal(a.name, a.email, a.phone, a.commission_rate);
}

// ── SCHEDULE VISIT ──
async function scheduleVisit(pid) {
  if (!currentUser) { toast('Please log in first','error'); return; }

  // Pre-check: make sure there's an active listing for this property
  try {
    const listings = await api('GET', `/api/listings?property_id=${pid}&status=active`);
    if (!listings || !listings.length) {
      toast('This property has no active listing and cannot be visited right now.', 'error');
      return;
    }
  } catch(e) {
    toast('Could not verify listing status. Please try again.', 'error');
    return;
  }

  const cont = document.getElementById('visitModalContent');
  cont.innerHTML = `
    <div class="form-row"><label>Visit Date</label><input type="date" id="vd-date" min="${new Date().toISOString().slice(0,10)}"/></div>
    <div class="form-row"><label>Preferred Time</label><input type="time" id="vd-time"/></div>
    <div class="modal-footer">
      <button class="btn btn-outline" onclick="closeModal('visitModal')">Cancel</button>
      <button class="btn btn-emerald" onclick="submitVisit(${pid})">Confirm</button>
    </div>
  `;
  closeModal('propertyModal');
  openModal('visitModal');
}

async function submitVisit(pid) {
  const vDate = document.getElementById('vd-date').value;
  const vTime = document.getElementById('vd-time').value;
  if (!vDate) return toast('Pick a visit date','error');
  try {
    await api('POST','/api/visits',{
      property_id: pid,
      client_id: currentUser.user_id,
      visit_date: vDate,
      visit_time: vTime || null
      // listing_date & listing_no are looked up server-side
    });
    toast('Visit scheduled successfully!');
    closeModal('visitModal');
  } catch(e) {
    toast(e.message,'error');
  }
}

// ── MY VISITS (CLIENT) ──
async function loadMyVisits() {
  const cont = document.getElementById('myVisitsContainer');
  const visits = await api('GET',`/api/visits?client_id=${currentUser.user_id}`);
  if (!visits.length) { cont.innerHTML = '<div class="empty"><div class="empty-icon">📅</div><p>No visits yet. Browse properties to schedule one!</p></div>'; return; }
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Property</th><th>Location</th><th>Visit Date</th><th>Time</th><th>Status</th><th>Agent</th><th>Feedback</th></tr></thead>
    <tbody>
      ${visits.map(v => `
        <tr>
          <td><strong>${v.address}</strong><br/><span style="font-size:.8rem;color:var(--text2);">${v.property_type}</span></td>
          <td>${v.locality}, ${v.city}</td>
          <td>${fmtDate(v.visit_date)}</td>
          <td>${v.visit_time||'—'}</td>
          <td><span class="chip vs-${v.visit_status}">${v.visit_status}</span></td>
          <td>${v.agent_name||'—'}</td>
          <td>
            ${v.visit_status==='completed'?
              v.feedback?`<em style="font-size:.85rem;color:var(--text2);">"${v.feedback}"</em>`:
              `<div style="display:flex;gap:6px;">
                <input type="text" id="fb-${v.property_id}-${v.client_id}-${v.visit_date}" placeholder="Leave feedback…" style="padding:6px 10px;border:1.5px solid var(--border);border-radius:6px;font-size:.85rem;font-family:inherit;"/>
                <button class="btn btn-sm btn-emerald" onclick="submitFeedback(${v.property_id},${v.client_id},'${v.visit_date}')">Send</button>
              </div>`
              :'—'}
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

async function submitFeedback(pid, cid, vdate) {
  const fb = document.getElementById(`fb-${pid}-${cid}-${vdate}`)?.value?.trim();
  if (!fb) return toast('Enter your feedback','error');
  try {
    const normDate = vdate.toString().split('T')[0].split(' ')[0];
    await api('PATCH',`/api/visits/${pid}/${cid}/${normDate}`,{ feedback: fb });
    toast('Feedback submitted!');
    loadMyVisits();
  } catch(e) { toast(e.message,'error'); }
}

// ── MY TRANSACTIONS (CLIENT) ──
async function loadMyTransactions() {
  const cont = document.getElementById('myTxnContainer');
  cont.innerHTML = '<div class="empty"><div class="empty-icon">⏳</div><p>Loading…</p></div>';
  try {
    const txns = await api('GET',`/api/transactions?client_id=${currentUser.user_id}`);
    if (!txns.length) {
      cont.innerHTML = '<div class="empty"><div class="empty-icon">💳</div><p>No transactions yet. Schedule visits and close deals to see history here!</p></div>'; return;
    }
    const totalSpent = txns.reduce((s,t)=>s+parseFloat(t.final_price||0),0);
    cont.innerHTML = `
      <div class="stats-grid" style="margin-bottom:24px;">
        <div class="stat-card"><div class="stat-icon">💰</div><div class="stat-val">${fmtPrice(totalSpent)}</div><div class="stat-label">Total Spent</div></div>
        <div class="stat-card"><div class="stat-icon">🏠</div><div class="stat-val">${txns.filter(t=>t.transaction_type==='sale').length}</div><div class="stat-label">Properties Bought</div></div>
        <div class="stat-card"><div class="stat-icon">🔑</div><div class="stat-val">${txns.filter(t=>t.transaction_type==='rent').length}</div><div class="stat-label">Properties Rented</div></div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>Property</th><th>Location</th><th>Type</th><th>Amount</th><th>Agent</th><th>Payment</th><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          ${txns.map(t=>`
            <tr>
              <td><strong>${t.address}</strong><br/><span style="font-size:.8rem;color:var(--text2);">${t.property_type}</span></td>
              <td>${t.locality}, ${t.city}</td>
              <td><span class="listing-badge lb-${t.transaction_type==='sale'?'sold':'rented'}">${t.transaction_type}</span></td>
              <td style="font-family:'Playfair Display',serif;font-weight:700;color:var(--navy);">${fmtPrice(t.final_price)}</td>
              <td>${t.agent_name}</td>
              <td>${t.payment_mode||'—'}</td>
              <td>${fmtDate(t.transaction_date)}</td>
              <td><span class="chip vs-${t.transaction_status}">${t.transaction_status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table></div>`;
  } catch(e) { cont.innerHTML = `<div class="empty"><p style="color:var(--red);">${e.message}</p></div>`; }
}

// ── AGENT: UNLISTED ──
async function loadUnlisted() {
  const cont = document.getElementById('unlistedContainer');
  const props = await api('GET','/api/properties');
  const listings = await api('GET','/api/listings?status=active');
  const listedIds = new Set(listings.map(l => l.property_id));
  const unlisted = props.filter(p => !listedIds.has(p.property_id));
  if (!unlisted.length) {
    cont.innerHTML = '<div class="empty"><div class="empty-icon">🏗</div><p>All properties are currently listed.</p></div>'; return;
  }
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Property ID</th><th>Address</th><th>Type</th><th>Location</th><th>Size</th><th>Action</th></tr></thead>
    <tbody>
      ${unlisted.map(p => `
        <tr>
          <td>#${p.property_id}</td>
          <td><strong>${p.address}</strong></td>
          <td><span class="prop-type-badge badge-${p.property_type}" style="margin:0;">${p.property_type}</span></td>
          <td>${p.locality}, ${p.city}</td>
          <td>${p.size_sqft||'—'} sqft</td>
          <td><button class="btn btn-emerald btn-sm" onclick="openListingModal(${p.property_id})">➕ Create Listing</button></td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

function openListingModal(pid) {
  const cont = document.getElementById('listingModalContent');
  const today = new Date().toISOString().slice(0,10);
  cont.innerHTML = `
    <div class="form-row"><label>Listing Type</label>
      <select id="lm-type"><option value="sale">Sale</option><option value="rent">Rent</option></select>
    </div>
    <div class="form-row"><label>Expected Price (₹)</label><input type="number" id="lm-price" placeholder="e.g. 5000000"/></div>
    <div class="two-col">
      <div class="form-row"><label>Available From</label><input type="date" id="lm-from" value="${today}"/></div>
      <div class="form-row"><label>Available To (optional)</label><input type="date" id="lm-to"/></div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-outline" onclick="closeModal('listingModal')">Cancel</button>
      <button class="btn btn-emerald" onclick="submitListing(${pid})">Create Listing</button>
    </div>
  `;
  openModal('listingModal');
}

async function submitListing(pid) {
  const price = parseFloat(document.getElementById('lm-price').value);
  if (!price || price <= 0) return toast('Enter a valid price','error');
  try {
    await api('POST','/api/listings',{
      property_id: pid,
      listing_type: document.getElementById('lm-type').value,
      expected_price: price,
      status: 'active',
      agent_id: currentUser.user_id,
      available_from: document.getElementById('lm-from').value,
      available_to: document.getElementById('lm-to').value || null
    });
    toast('Listing created!');
    closeModal('listingModal');
    loadUnlisted();
  } catch(e) {
    const msg = e.message.includes('Duplicate active listing') ? 'An active listing already exists for this property.' : e.message;
    toast(msg,'error');
  }
}

// ── AGENT: MY LISTINGS ──
async function loadMyListings() {
  const cont = document.getElementById('myListingsContainer');
  const listings = await api('GET',`/api/listings?agent_id=${currentUser.user_id}&status=active`);
  if (!listings.length) {
    cont.innerHTML = '<div class="empty"><div class="empty-icon">📋</div><p>No active listings. Head to Unlisted Pool to create one!</p></div>'; return;
  }
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Property</th><th>Type</th><th>Location</th><th>Listed Price</th><th>Exp. Commission</th><th>Availability</th><th>Actions</th></tr></thead>
    <tbody>
      ${listings.map(l => `
        <tr>
          <td><strong>${l.address}</strong></td>
          <td><span class="prop-type-badge badge-${l.property_type}" style="margin:0;">${l.listing_type}</span></td>
          <td>${l.locality}, ${l.city}</td>
          <td>${fmtPrice(l.expected_price)}</td>
          <td style="color:var(--emerald);font-weight:700;">${fmtPrice(l.expected_price * l.commission_rate / 100)}</td>
          <td>${fmtDate(l.available_from)}${l.available_to?' – '+fmtDate(l.available_to):''}</td>
          <td>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:nowrap;">
              <button class="btn btn-sm btn-amber" onclick="openTxnModal(${l.property_id},'${l.listing_date}',${l.listing_no},'${l.listing_type}',${l.commission_rate})">💰 Record Txn</button>
              <button onclick="deactivateListing(${l.property_id},'${l.listing_date}',${l.listing_no})" title="Deactivate Listing" style="background:none;border:none;color:var(--red);cursor:pointer;padding:4px;transition:opacity 0.2s;display:flex;align-items:center;justify-content:center;" onmouseover="this.style.opacity='0.6'" onmouseout="this.style.opacity='1'">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
              </button>
            </div>
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

// ── TXN MODAL ──
async function openTxnModal(pid, ldDate, ldNo, lType, commRate) {
  const clients = await api('GET','/api/clients');
  const today = new Date().toISOString().slice(0,10);
  const cont = document.getElementById('txnModalContent');
  cont.innerHTML = `
    <div class="form-row"><label>Client</label>
      <select id="tm-client">
        <option value="">-- Select Client --</option>
        ${clients.map(c=>`<option value="${c.client_id}">${c.name} (${c.email})</option>`).join('')}
      </select>
    </div>
    <div class="two-col">
      <div class="form-row"><label>Transaction Date</label><input type="date" id="tm-date" value="${today}"/></div>
      <div class="form-row"><label>Final Price (₹)</label><input type="number" id="tm-price" placeholder="Final agreed price"/></div>
    </div>
    <div class="form-row"><label>Payment Mode</label>
      <select id="tm-pay">
        <option value="bank_transfer">Bank Transfer</option>
        <option value="upi">UPI</option>
        <option value="cash">Cash</option>
        <option value="loan">Loan</option>
      </select>
    </div>
    ${lType==='rent'?`
      <div class="two-col">
        <div class="form-row"><label>Rent Start</label><input type="date" id="tm-start"/></div>
        <div class="form-row"><label>Rent End</label><input type="date" id="tm-end"/></div>
      </div>
    `:''}
    <div style="background:var(--emerald-pale);border-radius:8px;padding:12px;font-size:.9rem;color:var(--emerald);margin-bottom:8px;">
      Commission Rate: <strong>${commRate}%</strong> (applied from agent profile)
    </div>
    <div class="modal-footer">
      <button class="btn btn-outline" onclick="closeModal('txnModal')">Cancel</button>
      <button class="btn btn-emerald" onclick="submitTxn(${pid},'${ldDate}',${ldNo},'${lType}',${commRate})">Record Transaction</button>
    </div>
  `;
  openModal('txnModal');
}

async function submitTxn(pid, ldDate, ldNo, lType, commRate) {
  const clientId = document.getElementById('tm-client').value;
  const tDate    = document.getElementById('tm-date').value;
  const price    = parseFloat(document.getElementById('tm-price').value);
  const pay      = document.getElementById('tm-pay').value;
  if (!clientId) return toast('Select a client','error');
  if (!price || price <= 0) return toast('Enter a valid final price','error');
  const startD = lType==='rent'?document.getElementById('tm-start')?.value:null;
  const endD   = lType==='rent'?document.getElementById('tm-end')?.value:null;
  if (lType==='rent' && (!startD||!endD)) return toast('Enter rent start and end dates','error');
  try {
    await api('POST','/api/transactions',{
      property_id: pid, listing_date: ldDate, listing_no: ldNo,
      agent_id: currentUser.user_id, client_id: clientId,
      transaction_status: 'completed', transaction_type: lType,
      transaction_date: tDate, final_price: price,
      commission_rate_used: commRate, payment_mode: pay,
      start_date: startD, end_date: endD
    });
    toast('Transaction recorded!');
    closeModal('txnModal');
    loadMyListings();
  } catch(e) {
    const msg = e.message.includes('Cannot modify completed') ? 'This transaction is already completed and frozen.' : e.message;
    toast(msg,'error');
  }
}

// ── AGENT: VISITS ──
async function loadAgentVisits() {
  const cont = document.getElementById('agentVisitsContainer');
  const visits = await api('GET',`/api/visits?agent_id=${currentUser.user_id}`);
  if (!visits.length) {
    cont.innerHTML = '<div class="empty"><div class="empty-icon">👥</div><p>No visits assigned to you yet.</p></div>'; return;
  }
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Client</th><th>Property</th><th>Visit Date</th><th>Time</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>
      ${visits.map(v => `
        <tr>
          <td><strong>${v.client_name}</strong></td>
          <td>${v.address}<br/><span style="font-size:.8rem;color:var(--text2);">${v.locality}, ${v.city}</span></td>
          <td>${fmtDate(v.visit_date)}</td>
          <td>${v.visit_time||'—'}</td>
          <td><span class="chip vs-${v.visit_status}">${v.visit_status}</span></td>
          <td>
            ${v.visit_status!=='completed'&&v.visit_status!=='cancelled'?`
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-sm btn-emerald" onclick="updateVisitStatus(${v.property_id},${v.client_id},'${v.visit_date}','completed')">✓ Complete</button>
                <button class="btn btn-sm btn-danger" onclick="updateVisitStatus(${v.property_id},${v.client_id},'${v.visit_date}','cancelled')">✕ Cancel</button>
              </div>
            `:'<span class="lock-badge">🔒 Final</span>'}
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

async function updateVisitStatus(pid, cid, vdate, status) {
  try {
    await api('PATCH',`/api/visits/${pid}/${cid}/${vdate}`,{ visit_status: status });
    toast(`Visit marked as ${status}!`);
    loadAgentVisits();
  } catch(e) {
    const msg = e.message.includes('Listing inactive')?'Cannot update: listing is no longer active.':e.message;
    toast(msg,'error');
  }
}

// ── AGENT: TRANSACTIONS ──
async function loadAgentTxn() {
  const cont = document.getElementById('agentTxnContainer');
  const txns = await api('GET',`/api/transactions?agent_id=${currentUser.user_id}&status=completed`);
  if (!txns.length) {
    cont.innerHTML = '<div class="empty"><div class="empty-icon">💰</div><p>No completed transactions yet.</p></div>'; return;
  }
  cont.innerHTML = `
    <div class="stats-grid" style="margin-bottom:24px;">
      <div class="stat-card"><div class="stat-icon">💰</div>
        <div class="stat-val">${fmtPrice(txns.reduce((s,t)=>s+parseFloat(t.commission_amount||0),0))}</div>
        <div class="stat-label">Total Commission Earned</div>
      </div>
      <div class="stat-card"><div class="stat-icon">🏠</div>
        <div class="stat-val">${txns.length}</div>
        <div class="stat-label">Deals Closed</div>
      </div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Property</th><th>Client</th><th>Type</th><th>Final Price</th><th>Commission</th><th>Date</th><th>Payment</th></tr></thead>
      <tbody>
        ${txns.map(t=>`
          <tr>
            <td><strong>${t.address}</strong><br/><span style="font-size:.8rem;color:var(--text2);">${t.locality}, ${t.city}</span></td>
            <td>${t.client_name}</td>
            <td><span class="listing-badge lb-${t.transaction_type==='sale'?'sold':'rented'}">${t.transaction_type}</span></td>
            <td>${fmtPrice(t.final_price)}</td>
            <td style="color:var(--emerald);font-weight:700;">${fmtPrice(t.commission_amount)}</td>
            <td>${fmtDate(t.transaction_date)}</td>
            <td>${t.payment_mode||'—'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table></div>`;
}

// ── OWNER: REGISTER PROPERTY ──
async function loadRegisterPropertyPage() {
  await loadCities();
  // Re-populate city dropdown after load
  const el = document.getElementById('rp-city');
  if (el && citiesCache.length) {
    el.innerHTML = '<option value="">-- Select City --</option>' +
      citiesCache.map(c => `<option value="${c.city_id}">${c.name}, ${c.state}</option>`).join('');
  }
  renderAmenityFields();
}

function renderAmenityFields() {
  const type = document.getElementById('rp-type')?.value || 'flat';
  const cont = document.getElementById('amenitySection');
  if (!cont) return;
  let html = '<h4 style="color:var(--navy);margin-bottom:14px;">Amenities</h4>';
  if (type === 'flat') {
    html += `
      <div class="two-col">
        <div class="form-row"><label>Apartment Type</label><select id="am-apt-type"><option>1BHK</option><option>2BHK</option><option>3BHK</option><option>4BHK</option><option>Penthouse</option><option>Studio</option></select></div>
        <div class="form-row"><label>Floor Number</label><input type="number" id="am-floor" placeholder="e.g. 5"/></div>
      </div>
      <div class="two-col">
        <div class="form-row"><label>Total Floors</label><input type="number" id="am-total-floors" placeholder="e.g. 12"/></div>
        <div class="form-row"><label>Balconies</label><input type="number" id="am-balcony" placeholder="0"/></div>
      </div>
      <div class="two-col">
        <div class="form-row"><label>Maintenance (₹/mo)</label><input type="number" id="am-maint" placeholder="e.g. 2500"/></div>
        <div class="form-row"><label>Parking Spaces</label><input type="number" id="am-park" placeholder="0"/></div>
      </div>
      <div class="form-row"><label><input type="checkbox" id="am-lift"/> Has Lift</label></div>
    `;
  } else if (type === 'house') {
    html += `
      <div class="two-col">
        <div class="form-row"><label>Number of Floors</label><input type="number" id="am-hfloor" placeholder="e.g. 2"/></div>
        <div class="form-row"><label>Terrace Area (sqft)</label><input type="number" id="am-terrace" placeholder="e.g. 400"/></div>
      </div>
      <div class="two-col">
        <div class="form-row"><label>Servant Rooms</label><input type="number" id="am-servant" placeholder="0"/></div>
        <div class="form-row"><label>Pooja Rooms</label><input type="number" id="am-pooja" placeholder="0"/></div>
      </div>
      <div class="two-col">
        <div class="form-row"><label>Parking Type</label><select id="am-hpark"><option value="">None</option><option>Open</option><option>Covered</option><option>Basement</option></select></div>
        <div class="form-row"><label>Construction</label><select id="am-const"><option value="">Unknown</option><option>RCC</option><option>Load Bearing</option><option>Steel</option></select></div>
      </div>
      <div class="form-row"><label><input type="checkbox" id="am-garden"/> Private Garden</label></div>
    `;
  } else if (type === 'land') {
    html += `
      <div class="two-col">
        <div class="form-row"><label>Plot Length (ft)</label><input type="number" id="am-plen" placeholder="e.g. 60"/></div>
        <div class="form-row"><label>Plot Width (ft)</label><input type="number" id="am-pwid" placeholder="e.g. 40"/></div>
      </div>
      <div class="two-col">
        <div class="form-row"><label>Boundary Wall</label><select id="am-bwall"><option value="">None</option><option>Brick</option><option>Concrete</option><option>Fencing</option></select></div>
        <div class="form-row"><label>Open Sides</label><input type="number" id="am-open-sides" placeholder="e.g. 2"/></div>
      </div>
      <div class="form-row"><label>Land Use Type</label><select id="am-use"><option>Residential</option><option>Commercial</option><option>Agricultural</option><option>Industrial</option></select></div>
      <div class="form-row" style="display:flex;gap:20px;">
        <label><input type="checkbox" id="am-labeled"/> Labeled</label>
        <label><input type="checkbox" id="am-gated"/> Gated Colony</label>
      </div>
    `;
  }
  cont.innerHTML = html;
}

function getAmenityData(type) {
  if (type === 'flat') return {
    apartment_type: document.getElementById('am-apt-type')?.value,
    floor_number: document.getElementById('am-floor')?.value||null,
    total_floors: document.getElementById('am-total-floors')?.value||null,
    balcony_count: document.getElementById('am-balcony')?.value||0,
    maintenance_charge: document.getElementById('am-maint')?.value||null,
    parking_spaces: document.getElementById('am-park')?.value||0,
    has_lift: document.getElementById('am-lift')?.checked||false,
  };
  if (type === 'house') return {
    num_floors: document.getElementById('am-hfloor')?.value||null,
    terrace_area: document.getElementById('am-terrace')?.value||null,
    servant_room_count: document.getElementById('am-servant')?.value||0,
    pooja_room_count: document.getElementById('am-pooja')?.value||0,
    parking_type: document.getElementById('am-hpark')?.value||null,
    construction_type: document.getElementById('am-const')?.value||null,
    private_garden: document.getElementById('am-garden')?.checked||false,
  };
  if (type === 'land') return {
    plot_length: document.getElementById('am-plen')?.value||null,
    plot_width: document.getElementById('am-pwid')?.value||null,
    boundary_wall: document.getElementById('am-bwall')?.value||null,
    num_open_sides: document.getElementById('am-open-sides')?.value||null,
    land_use_type: document.getElementById('am-use')?.value||null,
    is_labled: document.getElementById('am-labeled')?.checked||false,
    is_gated_colony: document.getElementById('am-gated')?.checked||false,
  };
}

async function registerProperty() {
  const area_id = document.getElementById('rp-locality')?.value;
  const address = document.getElementById('rp-address')?.value?.trim();
  const property_type = document.getElementById('rp-type')?.value;
  const size_sqft = document.getElementById('rp-size')?.value || null;
  const built_year = document.getElementById('rp-year')?.value || null;
  const bedrooms = document.getElementById('rp-bed')?.value || null;
  if (!area_id) return toast('Select a locality','error');
  if (!address) return toast('Enter the full address','error');
  try {
    const r = await api('POST','/api/properties',{
      address, property_type, size_sqft, built_year, bedrooms, area_id,
      owner_id: currentUser.user_id,
      start_date: new Date().toISOString().slice(0,10),
      amenity: getAmenityData(property_type)
    });
    toast(`Property #${r.property_id} registered!`);
    // reset
    document.getElementById('rp-address').value = '';
    document.getElementById('rp-size').value = '';
    document.getElementById('rp-year').value = '';
    document.getElementById('rp-bed').value = '';
  } catch(e) {
    const msg = e.message.includes('Ownership overlap') ? 'Property already has an active owner.' : e.message;
    toast(msg,'error');
  }
}

// ── OWNER: PORTFOLIO ──
async function loadPortfolio() {
  const cont = document.getElementById('portfolioContainer');
  const ownerships = await api('GET',`/api/ownership?owner_id=${currentUser.user_id}`);
  if (!ownerships.length) {
    cont.innerHTML = '<div class="empty"><div class="empty-icon">📊</div><p>No properties in your portfolio yet. Register your first property!</p></div>'; return;
  }
  const listings = await api('GET','/api/listings');
  const listingMap = {};
  listings.forEach(l => { listingMap[l.property_id] = l; });

  cont.innerHTML = `<div class="prop-grid">
    ${ownerships.map(o => {
      const l = listingMap[o.property_id];
      return `
        <div class="prop-card">
          <img class="prop-img" src="${getPropImg(o.property_type, o.property_id)}" alt="${o.property_type}"/>
          <div class="prop-body">
            <span class="prop-type-badge badge-${o.property_type}">${o.property_type}</span>
            ${l?`<span class="listing-badge lb-${l.status}" style="margin-left:6px;">${l.status}</span>`:
               `<span class="listing-badge lb-pending" style="margin-left:6px;">not listed</span>`}
            <div class="prop-addr">${o.address}</div>
            <div class="prop-loc">📍 ${o.locality}, ${o.city}</div>
            ${l?`<div class="prop-price">${fmtPrice(l.expected_price)}</div>`:'<div class="prop-price" style="font-size:1rem;color:var(--text2);">No active listing</div>'}
            <div style="font-size:.82rem;color:var(--text3);margin-top:8px;">Owned since ${fmtDate(o.start_date)}${o.end_date?' – '+fmtDate(o.end_date):''}</div>
          </div>
          <div class="prop-card-footer" style="justify-content:space-between;">
            <button class="btn btn-outline btn-sm" onclick="openPropertyModal(${o.property_id},'${l?.listing_date||''}',${l?.listing_no||0})">Details</button>
            <button class="btn btn-sm btn-danger" onclick="deleteProperty(${o.property_id},'${o.address.replace(/'/g,'\\\\&apos;')}')">🗑 Delete</button>
          </div>
        </div>
      `;
    }).join('')}
  </div>`;
}

// ── OWNER: PERFORMANCE ──
async function loadOwnerPerformance() {
  const cont = document.getElementById('ownerPerfContainer');
  const ownerships = await api('GET',`/api/ownership?owner_id=${currentUser.user_id}`);
  const propIds = ownerships.map(o => o.property_id);
  const txns = await api('GET','/api/transactions?status=completed');
  const myTxns = txns.filter(t => propIds.includes(t.property_id));
  if (!myTxns.length) {
    cont.innerHTML = '<div class="empty"><div class="empty-icon">📈</div><p>No completed transactions on your properties yet.</p></div>'; return;
  }
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Property</th><th>Agent</th><th>Client</th><th>Type</th><th>Final Price</th><th>Commission Paid</th><th>Date</th></tr></thead>
    <tbody>
      ${myTxns.map(t=>`
        <tr>
          <td><strong>${t.address}</strong><br/><small>${t.locality}, ${t.city}</small></td>
          <td>${t.agent_name}</td>
          <td>${t.client_name}</td>
          <td><span class="listing-badge lb-${t.transaction_type==='sale'?'sold':'rented'}">${t.transaction_type}</span></td>
          <td>${fmtPrice(t.final_price)}</td>
          <td style="color:var(--red);">${fmtPrice(t.commission_amount)}</td>
          <td>${fmtDate(t.transaction_date)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

// ── ADMIN ──
async function loadAdminOverview() {
  const stats = await api('GET','/api/stats');
  // KPI Cards
  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card"><div class="stat-icon">👥</div><div class="stat-val">${stats.total_agents}</div><div class="stat-label">Total Agents</div></div>
    <div class="stat-card"><div class="stat-icon">🏘</div><div class="stat-val">${stats.total_properties}</div><div class="stat-label">Total Properties Listed</div></div>
    <div class="stat-card"><div class="stat-icon">📋</div><div class="stat-val">${stats.active_listings}</div><div class="stat-label">Active Listings (Inventory)</div></div>
    <div class="stat-card"><div class="stat-icon">📅</div><div class="stat-val">${stats.pending_visits}</div><div class="stat-label">Upcoming Visits</div></div>
    <div class="stat-card"><div class="stat-icon">✅</div><div class="stat-val">${stats.completed_transactions}</div><div class="stat-label">Deals Closed</div></div>
    <div class="stat-card"><div class="stat-icon">💰</div><div class="stat-val">${fmtPrice(stats.total_commission)}</div><div class="stat-label">Total Commission Paid</div></div>
    <div class="stat-card"><div class="stat-icon">👤</div><div class="stat-val">${stats.total_users}</div><div class="stat-label">Total Users</div></div>
  `;
  // Revenue Breakdown
  document.getElementById('revenueStats').innerHTML = `
    <div class="stat-card" style="border-left:4px solid var(--emerald);">
      <div class="stat-icon">🏷</div>
      <div class="stat-val" style="color:var(--emerald);">${fmtPrice(stats.transaction_volume)}</div>
      <div class="stat-label">Total Revenue</div>
    </div>
    <div class="stat-card" style="border-left:4px solid var(--navy);">
      <div class="stat-icon">🏠</div>
      <div class="stat-val" style="color:var(--navy);">${fmtPrice(stats.revenue_sale)}</div>
      <div class="stat-label">Revenue by Sale</div>
    </div>
    <div class="stat-card" style="border-left:4px solid var(--amber);">
      <div class="stat-icon">🔑</div>
      <div class="stat-val" style="color:var(--amber);">${fmtPrice(stats.revenue_rent)}</div>
      <div class="stat-label">Revenue by Rent</div>
    </div>
  `;
  // Agent Performance Table
  const perf = stats.agent_performance || [];
  document.getElementById('agentPerfTable').innerHTML = perf.length ? `<table>
    <thead><tr><th>Agent</th><th>Commission Rate</th><th>Deals Closed</th><th>Total Deal Value</th><th>Commission Earned</th></tr></thead>
    <tbody>
      ${perf.map(a=>`
        <tr>
          <td><strong>${a.agent_name}</strong></td>
          <td>${a.commission_rate}%</td>
          <td><span class="chip chip-agent">${a.deals_closed}</span></td>
          <td>${fmtPrice(a.total_deal_value)}</td>
          <td style="color:var(--emerald);font-weight:700;">${fmtPrice(a.commission_earned)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>` : '<div class="empty"><div class="empty-icon">📊</div><p>No agent transactions yet.</p></div>';
  // All Transactions Table
  const txns = await api('GET','/api/transactions');
  document.getElementById('adminTxnTable').innerHTML = `<table>
    <thead><tr><th>ID</th><th>Property</th><th>Agent</th><th>Client</th><th>Type</th><th>Final Price</th><th>Commission</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
    <tbody>
      ${txns.map(t=>`
        <tr class="${t.transaction_status==='completed'?'locked-row':''}">
          <td>#${t.transaction_id}</td>
          <td><small>${t.address}</small></td>
          <td>${t.agent_name}</td>
          <td>${t.client_name}</td>
          <td>${t.transaction_type}</td>
          <td>${fmtPrice(t.final_price)}</td>
          <td>${fmtPrice(t.commission_amount)}</td>
          <td><span class="chip vs-${t.transaction_status==='completed'?'completed':t.transaction_status==='cancelled'?'cancelled':'requested'}">${t.transaction_status}</span></td>
          <td>${fmtDate(t.transaction_date)}</td>
          <td>
            ${t.transaction_status==='completed'
              ?'<span class="lock-badge">🔒 Frozen</span>'
              :`<button class="btn btn-sm btn-danger" onclick="cancelTxn(${t.transaction_id})">Cancel</button>`}
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table>`;
}

async function cancelTxn(id) {
  if (!confirm('Cancel this transaction?')) return;
  try {
    await api('PATCH',`/api/transactions/${id}`,{ transaction_status:'cancelled' });
    toast('Transaction cancelled.');
    loadAdminOverview();
  } catch(e) {
    const msg = e.message.includes('Cannot modify completed') ? 'This transaction is frozen and cannot be modified.' : e.message;
    toast(msg,'error');
  }
}

async function loadAdminUsers() {
  const users = await api('GET','/api/users');
  document.getElementById('adminUsersTable').innerHTML = `<table>
    <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Roles</th><th>Actions</th></tr></thead>
    <tbody>
      ${users.map(u=>`
        <tr>
          <td>#${u.user_id}</td>
          <td><strong>${u.name}</strong></td>
          <td>${u.email}</td>
          <td>${u.phone||'—'}</td>
          <td>${(u.roles||'').split(',').filter(Boolean).map(r=>
            `<span class="chip chip-${r.trim()}" style="margin:2px;">${r.trim()}</span>`
          ).join(' ')}</td>
          <td>
            <button class="btn btn-sm btn-danger" onclick="deleteUser(${u.user_id},'${u.name.replace(/'/g,'\\&apos;')}')" title="Delete user">🗑 Delete</button>
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table>`;
}

async function deleteUser(id, name) {
  if (!confirm(`Permanently delete user "${name}" and all their data?`)) return;
  try {
    await api('DELETE',`/api/users/${id}`);
    toast(`User "${name}" deleted.`);
    loadAdminUsers();
  } catch(e) { toast(e.message,'error'); }
}

async function loadAdminProperties() {
  const cont = document.getElementById('adminPropsContainer');
  const props = await api('GET','/api/properties');
  const listings = await api('GET','/api/listings');
  const lMap = {};
  listings.forEach(l => { if (!lMap[l.property_id]) lMap[l.property_id] = l; });
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>Address</th><th>Type</th><th>Location</th><th>Size</th><th>Listing Status</th><th>Actions</th></tr></thead>
    <tbody>
      ${props.map(p=>`
        <tr>
          <td>#${p.property_id}</td>
          <td>${p.address}</td>
          <td><span class="prop-type-badge badge-${p.property_type}" style="margin:0;">${p.property_type}</span></td>
          <td>${p.locality}, ${p.city}</td>
          <td>${p.size_sqft||'—'} sqft</td>
          <td>${lMap[p.property_id]?`<span class="listing-badge lb-${lMap[p.property_id].status}">${lMap[p.property_id].status}</span>`:'<em style="color:var(--text3);">Not listed</em>'}</td>
          <td>
            <button class="btn btn-sm btn-danger" onclick="deleteProperty(${p.property_id},'${p.address.replace(/'/g,'\\&apos;')}')">🗑 Delete</button>
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

async function deleteProperty(id, address) {
  if (!confirm(`Permanently delete property "${address}" and all related data (listings, visits, transactions)?`)) return;
  try {
    await api('DELETE',`/api/properties/${id}`);
    toast('Property deleted.');
    if (activeRole === 'admin') loadAdminProperties();
    else if (activeRole === 'owner') loadPortfolio();
  } catch(e) { toast(e.message,'error'); }
}

async function loadAdminListings() {
  const cont = document.getElementById('adminListingsContainer');
  const listings = await api('GET','/api/listings');
  cont.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Property</th><th>Agent</th><th>Type</th><th>Price</th><th>Status</th><th>Listed</th><th>Available</th><th>Actions</th></tr></thead>
    <tbody>
      ${listings.map(l=>`
        <tr>
          <td>${l.address}<br/><small>${l.locality}, ${l.city}</small></td>
          <td>${l.agent_name}</td>
          <td>${l.listing_type}</td>
          <td>${fmtPrice(l.expected_price)}</td>
          <td><span class="listing-badge lb-${l.status}">${l.status}</span></td>
          <td>${fmtDate(l.listing_date)}</td>
          <td>${fmtDate(l.available_from)}${l.available_to?' – '+fmtDate(l.available_to):''}</td>
          <td>
            ${l.status==='active'?
              `<button class="btn btn-sm btn-outline" onclick="deactivateListing(${l.property_id},'${l.listing_date}',${l.listing_no})">Deactivate</button>`:
              `<span class="lock-badge">🔒 ${l.status}</span>`}
          </td>
        </tr>
      `).join('')}
    </tbody>
  </table></div>`;
}

async function deactivateListing(pid, ldate, lno) {
  if (!confirm('Deactivate this listing?')) return;
  try {
    await api('PATCH',`/api/listings/${pid}/${ldate}/${lno}`,{ status:'inactive' });
    toast('Listing deactivated.');
    if (activeRole === 'admin') loadAdminListings();
    else if (activeRole === 'agent') loadMyListings();
  } catch(e) { toast(e.message,'error'); }
}

// ── CONTACT AGENT ──
function openAgentModal(name, email, phone, commRate) {
  const cont = document.getElementById('agentModalContent');
  const initials = (name||'??').split(' ').map(w=>w[0]||'').join('').toUpperCase().slice(0,2);
  
  cont.innerHTML = `
    <div style="display:flex;align-items:center;gap:20px;margin-bottom:24px;">
      <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--navy),var(--emerald));display:flex;align-items:center;justify-content:center;font-size:1.6rem;font-weight:700;color:#fff;flex-shrink:0;">${initials}</div>
      <div>
        <div style="font-size:1.3rem;font-weight:700;color:var(--navy);">${name || 'Agent'}</div>
        <div style="font-size:.85rem;color:var(--emerald);font-weight:600;">Real Estate Agent</div>
      </div>
    </div>
    
    <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;">
      <div style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--border);">
        <span style="font-size:1.2rem;">📧</span>
        <div>
          <div style="font-size:.75rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Email</div>
          <div style="font-weight:600;color:var(--text);">${email || '—'}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--border);">
        <span style="font-size:1.2rem;">📞</span>
        <div>
          <div style="font-size:.75rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Phone</div>
          <div style="font-weight:600;color:var(--text);">${phone || '—'}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:12px;padding:14px 16px;">
        <span style="font-size:1.2rem;">💰</span>
        <div>
          <div style="font-size:.75rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Commission Rate</div>
          <div style="font-weight:600;color:var(--amber);">${commRate || 0}%</div>
        </div>
      </div>
    </div>
    <div style="margin-top:16px;display:flex;gap:10px;">
      ${email ? `<a href="mailto:${email}" class="btn btn-emerald" style="flex:1;text-align:center;text-decoration:none;">✉ Send Email</a>` : ''}
      ${phone ? `<a href="tel:${phone}" class="btn btn-outline" style="flex:1;text-align:center;text-decoration:none;border-color:var(--navy);color:var(--navy);">📞 Call Agent</a>` : ''}
    </div>`;
  openModal('agentModal');
}

// ── USER PROFILE ──
async function showProfilePage() {
  if (!currentUser) return;
  const cont = document.getElementById('profileModalContent');
  cont.innerHTML = '<div class="empty"><div class="empty-icon">⏳</div><p>Loading…</p></div>';
  openModal('profileModal');
  try {
    const u = await api('GET', '/api/me');
    const initials = u.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    cont.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:24px;">
        <div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,var(--navy),var(--emerald));display:flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:700;color:#fff;">${initials}</div>
        <div style="font-size:1.2rem;font-weight:700;color:var(--navy);">${u.name}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
          ${u.roles.map(r=>`<span class="chip chip-${r}">${r}</span>`).join('')}
        </div>
      </div>
      <div id="profileViewMode">
        <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;margin-bottom:16px;">
          <div style="padding:14px 16px;border-bottom:1px solid var(--border);">
            <div style="font-size:.75rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Full Name</div>
            <div style="font-weight:600;margin-top:2px;">${u.name}</div>
          </div>
          <div style="padding:14px 16px;border-bottom:1px solid var(--border);">
            <div style="font-size:.75rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Email</div>
            <div style="font-weight:600;margin-top:2px;">${u.email}</div>
          </div>
          <div style="padding:14px 16px;">
            <div style="font-size:.75rem;color:var(--text3);text-transform:uppercase;font-weight:600;">Phone</div>
            <div style="font-weight:600;margin-top:2px;">${u.phone || '—'}</div>
          </div>
        </div>
        <button class="btn btn-outline btn-full" onclick="showProfileEdit(${JSON.stringify(u).replace(/"/g,'&quot;')})">✏ Edit Profile</button>
      </div>`;
  } catch(e) {
    cont.innerHTML = `<div class="empty"><p style="color:var(--red);">${e.message}</p></div>`;
  }
}

function showProfileEdit(u) {
  document.getElementById('profileViewMode').innerHTML = `
    <div class="form-row"><label>Full Name</label><input type="text" id="edit-name" value="${u.name}"/></div>
    <div class="form-row"><label>Phone</label><input type="text" id="edit-phone" value="${u.phone||''}" maxlength="10"/></div>
    <div class="form-row"><label>New Password <span style="font-size:.78rem;color:var(--text3);">(leave blank to keep current)</span></label>
      <input type="password" id="edit-pass" placeholder="Enter new password…"/></div>
    <div style="display:flex;gap:10px;margin-top:16px;">
      <button class="btn btn-emerald" style="flex:1;" onclick="saveProfile(${u.user_id})">💾 Save Changes</button>
      <button class="btn btn-outline" onclick="showProfilePage()">Cancel</button>
    </div>`;
}

async function saveProfile(uid) {
  const name  = document.getElementById('edit-name')?.value.trim();
  const phone = document.getElementById('edit-phone')?.value.trim();
  const pass  = document.getElementById('edit-pass')?.value;
  if (!name) return toast('Name cannot be empty','error');
  if (/\d/.test(name)) return toast('Name cannot contain numbers','error');
  if (phone && !/^\d{10}$/.test(phone)) return toast('Phone must be exactly 10 digits','error');
  const body = { name, phone: phone || null };
  if (pass) body.password = pass;
  try {
    await api('PATCH', `/api/users/${uid}`, body);
    currentUser.name = name;
    document.getElementById('navUserName').textContent = name;
    toast('Profile updated successfully!');
    showProfilePage();
  } catch(e) { toast(e.message,'error'); }
}

// ── INIT ──
window.addEventListener('DOMContentLoaded', async () => {
  // Attach 3D tilt logic to team cards
  const cards = document.querySelectorAll('.team-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -8;
      const rotateY = ((x - centerX) / centerX) * 8;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = `perspective(1000px) rotateX(0) rotateY(0) scale(1)`;
    });
  });

  if (token) {
    try {
      await initDashboard();
    } catch {
      logout();
    }
  } else {
    document.getElementById('heroSection').style.display = 'block';
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
//  HYBRID AI AGENT — CHAT WIDGET
// ═══════════════════════════════════════════════════════════════════════════════

let aiChatOpen = false;
let aiHistory  = [];   // { role: 'user'|'assistant', text: string }
let aiLoading  = false;

function toggleAiChat() {
  aiChatOpen = !aiChatOpen;
  const panel = document.getElementById('aiChatPanel');
  const fab   = document.getElementById('aiFab');
  panel.classList.toggle('open', aiChatOpen);
  fab.style.background = aiChatOpen
    ? 'linear-gradient(135deg,#818cf8,#a78bfa)'
    : 'linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#06b6d4 100%)';
  if (aiChatOpen) {
    setTimeout(() => document.getElementById('aiInput').focus(), 300);
  }
}

function clearAiChat() {
  aiHistory = [];
  const messages = document.getElementById('aiMessages');
  messages.innerHTML = `
    <div class="ai-msg ai-msg-bot">
      <div class="ai-msg-bubble">
        <p>Chat cleared! Ask me anything about properties. 🏠</p>
      </div>
    </div>`;
  document.getElementById('aiModeBar').style.display = 'none';
  document.getElementById('aiChips').style.display = 'flex';
}

function aiInputKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendAiMessage();
  }
}

function autoResizeAiInput(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function sendAiChip(btn) {
  const text = btn.textContent.replace(/^[^\w]+/, '').trim();
  document.getElementById('aiInput').value = text;
  document.getElementById('aiChips').style.display = 'none';
  sendAiMessage();
}

async function sendAiMessage() {
  if (aiLoading) return;
  const input = document.getElementById('aiInput');
  const message = input.value.trim();
  if (!message) return;

  // Clear input
  input.value = '';
  input.style.height = 'auto';

  // Hide chips after first message
  document.getElementById('aiChips').style.display = 'none';

  // Append user bubble
  appendAiMessage('user', message);
  aiHistory.push({ role: 'user', text: message });

  // Show typing
  aiLoading = true;
  document.getElementById('aiSendBtn').disabled = true;
  document.getElementById('aiTyping').style.display = 'flex';
  scrollAiMessages();

  try {
    const res = await fetch(`${API}/api/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: aiHistory.slice(-8) })
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Agent error');

    // Update mode bar
    showAiModeBar(data.mode);

    // Build response bubble
    const botText = data.answer || 'I could not find an answer. Please try again.';
    aiHistory.push({ role: 'assistant', text: botText });

    // Build HTML for response
    let htmlExtra = '';
    if (data.mode === 'SQL' && data.results && data.results.length > 0) {
      const cards = data.results.slice(0, 5).map(r => buildResultCard(r)).join('');
      htmlExtra = `<div class="ai-result-cards">${cards}</div>`;
    }

    appendAiMessage('bot', botText, htmlExtra);

  } catch (err) {
    appendAiMessage('bot', `⚠️ ${err.message || 'Something went wrong. Please try again.'}`);
  } finally {
    aiLoading = false;
    document.getElementById('aiSendBtn').disabled = false;
    document.getElementById('aiTyping').style.display = 'none';
    scrollAiMessages();
  }
}

function buildResultCard(r) {
  const price = formatAiPrice(r.expected_price || r.final_price);
  const type  = r.property_type || r.listing_type || '';
  const loc   = [r.locality, r.city].filter(Boolean).join(', ');
  const addr  = r.address || '';
  const beds  = r.bedrooms ? `🛏 ${r.bedrooms} BHK` : '';
  const size  = r.size_sqft ? `📐 ${r.size_sqft} sqft` : '';
  const lt    = r.listing_type ? (r.listing_type === 'sale' ? '🏷 For Sale' : '🔑 For Rent') : '';
  const status = r.status ? `• ${r.status}` : '';

  return `
    <div class="ai-result-card">
      <div class="ai-result-card-title">
        ${type ? `[${type.toUpperCase()}]` : ''} ${addr || 'Property #' + (r.property_id || '')}
      </div>
      <div style="color:#94a3b8;font-size:0.78rem;margin-bottom:4px;">📍 ${loc || '—'}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
        ${price ? `<span class="ai-result-card-price">${price}</span>` : ''}
        ${lt ? `<span style="color:#94a3b8;font-size:0.75rem;">${lt} ${status}</span>` : ''}
      </div>
      ${beds || size ? `<div style="margin-top:4px;font-size:0.75rem;color:#64748b;">${[beds,size].filter(Boolean).join('  ')}</div>` : ''}
    </div>`;
}

function formatAiPrice(v) {
  if (!v) return '';
  v = parseFloat(v);
  if (v >= 1e7) return '₹' + (v / 1e7).toFixed(2) + ' Cr';
  if (v >= 1e5) return '₹' + (v / 1e5).toFixed(2) + ' L';
  return '₹' + v.toLocaleString('en-IN');
}

function showAiModeBar(mode) {
  const bar   = document.getElementById('aiModeBar');
  const badge = document.getElementById('aiModeBadge');
  const desc  = document.getElementById('aiModeDesc');
  bar.style.display = 'flex';

  if (mode === 'SQL') {
    badge.className = 'ai-mode-badge sql';
    badge.textContent = '🔍 SQL';
    desc.textContent  = 'Searched live database';
  } else if (mode === 'RAG') {
    badge.className = 'ai-mode-badge rag';
    badge.textContent = '📚 RAG';
    desc.textContent  = 'Retrieved property context';
  } else {
    badge.className = 'ai-mode-badge';
    badge.textContent = '⚠ Error';
    desc.textContent  = mode;
  }
}

function appendAiMessage(role, text, extraHtml = '') {
  const container = document.getElementById('aiMessages');
  const div = document.createElement('div');
  div.className = `ai-msg ai-msg-${role === 'user' ? 'user' : 'bot'}`;

  // Simple markdown-ish rendering
  const html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="background:rgba(99,102,241,0.15);padding:1px 5px;border-radius:4px;font-size:0.85em;">$1</code>')
    .replace(/•\s?/g, '<br>• ')
    .replace(/\n/g, '<br>');

  div.innerHTML = `<div class="ai-msg-bubble">${html}${extraHtml}</div>`;
  container.appendChild(div);
  scrollAiMessages();
}

function scrollAiMessages() {
  const el = document.getElementById('aiMessages');
  el.scrollTop = el.scrollHeight;
}