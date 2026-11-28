/**
 * ADMIN PANEL (/admin)
 * - Real backend auth (HMAC-SHA256 session cookie + Bearer token)
 * - KPI Dashboard (total, available, reserved, sold, leads)
 * - Vehicles CRUD + image upload + primary image selection + status toggle
 * - Leads management (new, contacted, negotiating, closed)
 * - Site Settings editor
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getStatusClass, showToast } from '../app.js';

let currentTab = 'vehicles';
let adminVehicles = [];
let adminLeads = [];
let editingVehicle = null;

export async function renderAdmin() {
  const root = document.getElementById('app-root');
  root.innerHTML = `<div class="page-loading" style="padding-top:72px;"><div class="spinner"></div></div>`;

  try {
    const me = await apiFetch('/api/auth/me');
    if (me.authenticated) {
      await loadDashboard(root);
      return;
    }
  } catch {}

  renderLogin(root);
}

function renderLogin(root) {
  root.innerHTML = `
<div style="padding-top:72px;min-height:100vh;background:var(--bg-void);display:grid;place-items:center;padding:24px;">
  <div class="panel-box" style="width:100%;max-width:420px;">
    <span class="eyebrow">Panel Administrativo</span>
    <h1 style="font-family:Manrope,Inter,sans-serif;font-size:24px;font-weight:600;margin-bottom:8px;">Iniciar sesión</h1>
    <p style="font-size:13.5px;color:var(--text-secondary);margin-bottom:24px;">Acceso restringido a administradores autorizados.</p>
    <form id="admin-login-form" style="display:grid;gap:14px;">
      <div class="field-group">
        <label class="field-label" for="adm-email">Correo electrónico</label>
        <input type="email" id="adm-email" class="field-control" required placeholder="admin@apexmotors.example" autocomplete="username">
      </div>
      <div class="field-group">
        <label class="field-label" for="adm-pass">Contraseña</label>
        <input type="password" id="adm-pass" class="field-control" required placeholder="••••••••" autocomplete="current-password">
      </div>
      <button type="submit" class="btn-primary" style="border-radius:99px;height:46px;">Ingresar</button>
      <div id="adm-login-err" role="alert" style="color:#fca5a5;font-size:13px;"></div>
    </form>
  </div>
</div>`;

  document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('adm-email').value.trim();
    const password = document.getElementById('adm-pass').value;
    const errEl = document.getElementById('adm-login-err');
    errEl.textContent = '';
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res.token) sessionStorage.setItem('apex_token', res.token);
      await loadDashboard(root);
    } catch (err) {
      errEl.textContent = err.message || 'Credenciales incorrectas';
    }
  });
}

async function loadDashboard(root) {
  const [vRes, lRes] = await Promise.all([
    apiFetch('/api/vehicles?sort=newest'),
    apiFetch('/api/leads')
  ]);
  adminVehicles = vRes.vehicles || [];
  adminLeads = lRes.leads || [];
  renderDashboardUI(root);
}

function renderDashboardUI(root) {
  const total = adminVehicles.length;
  const available = adminVehicles.filter(v => v.status === 'available').length;
  const reserved = adminVehicles.filter(v => v.status === 'reserved').length;
  const sold = adminVehicles.filter(v => v.status === 'sold').length;
  const leadsCount = adminLeads.length;

  root.innerHTML = `
<div style="padding-top:72px;min-height:100vh;background:var(--bg-void);">
  <div class="page-section" style="padding-top:36px;padding-bottom:80px;">
    <div class="section-header" style="margin-bottom:28px;">
      <div>
        <span class="eyebrow">Administración</span>
        <h1 class="section-title" style="font-size:32px;">Panel de Control</h1>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn-primary" id="btn-new-vehicle" style="border-radius:99px;">+ Añadir vehículo</button>
        <button class="btn-secondary" id="btn-admin-logout" style="border-radius:99px;">Cerrar sesión</button>
      </div>
    </div>

    <!-- KPIs -->
    <div class="kpi-grid">
      <div class="kpi-card"><small>Total vehículos</small><strong>${total}</strong></div>
      <div class="kpi-card"><small>Disponibles</small><strong style="color:#6ee7b7;">${available}</strong></div>
      <div class="kpi-card"><small>Reservados</small><strong style="color:#fcd34d;">${reserved}</strong></div>
      <div class="kpi-card"><small>Vendidos</small><strong style="color:#fca5a5;">${sold}</strong></div>
      <div class="kpi-card"><small>Consultas</small><strong>${leadsCount}</strong></div>
    </div>

    <!-- Tabs -->
    <div style="display:flex;gap:10px;margin-bottom:24px;border-bottom:1px solid var(--border-subtle);padding-bottom:14px;">
      <button class="${currentTab === 'vehicles' ? 'btn-primary' : 'btn-secondary'}" data-tab="vehicles" style="border-radius:99px;height:38px;font-size:12.5px;">Vehículos (${total})</button>
      <button class="${currentTab === 'leads' ? 'btn-primary' : 'btn-secondary'}" data-tab="leads" style="border-radius:99px;height:38px;font-size:12.5px;">Consultas (${leadsCount})</button>
      <button class="${currentTab === 'settings' ? 'btn-primary' : 'btn-secondary'}" data-tab="settings" style="border-radius:99px;height:38px;font-size:12.5px;">Configuración</button>
    </div>

    <div id="admin-tab-content"></div>
  </div>
</div>

<!-- Vehicle Modal -->
<div class="lightbox" id="vehicle-modal" role="dialog" aria-modal="true" aria-label="Formulario de vehículo" style="overflow-y:auto;align-items:flex-start;padding-top:48px;">
  <div class="panel-box" style="width:100%;max-width:720px;position:relative;margin-bottom:48px;">
    <button id="close-vehicle-modal" aria-label="Cerrar" style="position:absolute;top:20px;right:20px;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;">&times;</button>
    <h2 id="vm-title" style="font-size:20px;font-weight:600;margin-bottom:20px;">Añadir vehículo</h2>
    <form id="vehicle-form" style="display:grid;gap:14px;">
      <input type="hidden" name="id">
      <div class="two-col-grid" style="gap:12px;">
        <div class="field-group"><label class="field-label">Marca *</label><input name="brand" class="field-control" required></div>
        <div class="field-group"><label class="field-label">Modelo *</label><input name="model" class="field-control" required></div>
        <div class="field-group"><label class="field-label">Versión</label><input name="version" class="field-control"></div>
        <div class="field-group"><label class="field-label">Año *</label><input name="year" type="number" class="field-control" required min="1995" max="2030"></div>
        <div class="field-group"><label class="field-label">Precio (USD) *</label><input name="price" type="number" class="field-control" required min="0"></div>
        <div class="field-group"><label class="field-label">Kilometraje</label><input name="mileage" type="number" class="field-control" min="0" value="0"></div>
        <div class="field-group"><label class="field-label">Transmisión</label><input name="transmission" class="field-control" value="Automática"></div>
        <div class="field-group"><label class="field-label">Combustible</label><input name="fuel_type" class="field-control" value="Gasolina"></div>
        <div class="field-group"><label class="field-label">Tipo</label><input name="body_type" class="field-control" value="SUV"></div>
        <div class="field-group"><label class="field-label">Tracción</label><input name="drivetrain" class="field-control" value="AWD"></div>
        <div class="field-group"><label class="field-label">Motor</label><input name="engine" class="field-control"></div>
        <div class="field-group"><label class="field-label">Estado</label>
          <select name="status" class="field-control">
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
          </select>
        </div>
        <div class="field-group"><label class="field-label">Color exterior</label><input name="exterior_color" class="field-control"></div>
        <div class="field-group"><label class="field-label">Color interior</label><input name="interior_color" class="field-control"></div>
      </div>
      <div class="field-group"><label class="field-label">Descripción</label><textarea name="description" class="field-control" rows="3"></textarea></div>
      <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer;">
        <input type="checkbox" name="featured"> Mostrar como destacado en el inicio
      </label>

      <!-- Image Upload -->
      <div class="field-group">
        <label class="field-label">Fotografías (subir archivos o pegar URL)</label>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <input type="file" id="vm-file-input" accept="image/png,image/jpeg,image/webp" multiple style="font-size:12.5px;">
          <input type="text" id="vm-url-input" class="field-control" placeholder="https://... (opcional)" style="flex:1;min-width:180px;">
          <button type="button" id="vm-add-url" class="btn-secondary" style="height:44px;">Añadir URL</button>
        </div>
        <div id="vm-images-preview" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;"></div>
      </div>

      <button type="submit" class="btn-primary" style="border-radius:99px;height:46px;">Guardar vehículo</button>
    </form>
  </div>
</div>`;

  renderTabContent(root);

  root.querySelectorAll('[data-tab]').forEach(b => {
    b.addEventListener('click', () => {
      currentTab = b.dataset.tab;
      renderDashboardUI(root);
    });
  });

  document.getElementById('btn-admin-logout')?.addEventListener('click', async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    sessionStorage.removeItem('apex_token');
    renderLogin(root);
  });

  document.getElementById('btn-new-vehicle')?.addEventListener('click', () => openVehicleModal(null, root));
  document.getElementById('close-vehicle-modal')?.addEventListener('click', () => {
    document.getElementById('vehicle-modal')?.classList.remove('open');
  });
}

function renderTabContent(root) {
  const container = document.getElementById('admin-tab-content');
  if (!container) return;

  if (currentTab === 'vehicles') {
    container.innerHTML = `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Vehículo</th>
            <th>Año</th>
            <th>Precio</th>
            <th>Kilometraje</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${adminVehicles.map(v => `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:12px;">
                  ${v.images?.[0]?.image_url ? `<img src="${v.images[0].image_url}" alt="" style="width:56px;height:38px;object-fit:cover;border-radius:4px;">` : ''}
                  <div>
                    <strong>${v.brand} ${v.model}</strong>
                    <div style="font-size:12px;color:var(--text-secondary);">${v.version || v.body_type}</div>
                  </div>
                </div>
              </td>
              <td>${v.year}</td>
              <td>${formatPrice(v.price)}</td>
              <td>${formatMileage(v.mileage)}</td>
              <td>
                <select class="field-control adm-status-sel" data-id="${v.id}" style="height:34px;font-size:12.5px;width:130px;">
                  <option value="available" ${v.status === 'available' ? 'selected' : ''}>Disponible</option>
                  <option value="reserved" ${v.status === 'reserved' ? 'selected' : ''}>Reservado</option>
                  <option value="sold" ${v.status === 'sold' ? 'selected' : ''}>Vendido</option>
                </select>
              </td>
              <td>
                <div style="display:flex;gap:8px;">
                  <button class="btn-secondary adm-edit-v" data-id="${v.id}" style="height:34px;padding:0 12px;font-size:12px;">Editar</button>
                  <button class="btn-secondary adm-del-v" data-id="${v.id}" style="height:34px;padding:0 12px;font-size:12px;color:#fca5a5;border-color:rgba(239,68,68,.35);">Eliminar</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

    container.querySelectorAll('.adm-status-sel').forEach(sel => {
      sel.addEventListener('change', async () => {
        try {
          await apiFetch(`/api/vehicles/${sel.dataset.id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: sel.value })
          });
          showToast('Estado actualizado');
          await loadDashboard(root);
        } catch (err) { showToast(err.message); }
      });
    });

    container.querySelectorAll('.adm-edit-v').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = adminVehicles.find(item => item.id === btn.dataset.id);
        if (v) openVehicleModal(v, root);
      });
    });

    container.querySelectorAll('.adm-del-v').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('¿Eliminar este vehículo del inventario?')) return;
        try {
          await apiFetch(`/api/vehicles/${btn.dataset.id}`, { method: 'DELETE' });
          showToast('Vehículo eliminado');
          await loadDashboard(root);
        } catch (err) { showToast(err.message); }
      });
    });
  } else if (currentTab === 'leads') {
    container.innerHTML = `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Interesado</th>
            <th>Vehículo</th>
            <th>Tipo</th>
            <th>Mensaje</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          ${adminLeads.map(l => `
            <tr>
              <td style="white-space:nowrap;color:var(--text-secondary);">${new Date(l.created_at).toLocaleDateString()}</td>
              <td>
                <strong>${l.name}</strong>
                <div style="font-size:12px;color:var(--text-secondary);">${l.phone} ${l.email ? '· ' + l.email : ''}</div>
              </td>
              <td>${l.vehicle_label || 'General'}</td>
              <td style="text-transform:capitalize;">${l.lead_type.replace('_', ' ')}</td>
              <td style="max-width:240px;color:var(--text-secondary);">${l.message || '—'}</td>
              <td>
                <select class="field-control adm-lead-sel" data-id="${l.id}" style="height:34px;font-size:12.5px;width:145px;">
                  <option value="new" ${l.status === 'new' ? 'selected' : ''}>Nueva</option>
                  <option value="contacted" ${l.status === 'contacted' ? 'selected' : ''}>Contactado</option>
                  <option value="negotiating" ${l.status === 'negotiating' ? 'selected' : ''}>En negociación</option>
                  <option value="closed" ${l.status === 'closed' ? 'selected' : ''}>Cerrada</option>
                </select>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;

    container.querySelectorAll('.adm-lead-sel').forEach(sel => {
      sel.addEventListener('change', async () => {
        try {
          await apiFetch(`/api/leads/${sel.dataset.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value })
          });
          showToast('Seguimiento actualizado');
        } catch (err) { showToast(err.message); }
      });
    });
  } else if (currentTab === 'settings') {
    apiFetch('/api/settings').then(s => {
      container.innerHTML = `
      <div class="panel-box" style="max-width:640px;">
        <h2 style="font-size:18px;font-weight:600;margin-bottom:18px;">Datos del Concesionario</h2>
        <form id="adm-settings-form" style="display:grid;gap:14px;">
          <div class="field-group"><label class="field-label">Nombre del Dealer</label><input name="dealer_name" class="field-control" value="${s.dealer_name || ''}"></div>
          <div class="field-group"><label class="field-label">WhatsApp (solo dígitos, ej. 18095550190)</label><input name="whatsapp_number" class="field-control" value="${s.whatsapp_number || ''}"></div>
          <div class="field-group"><label class="field-label">Teléfono visible</label><input name="phone" class="field-control" value="${s.phone || ''}"></div>
          <div class="field-group"><label class="field-label">Correo</label><input name="email" class="field-control" value="${s.email || ''}"></div>
          <div class="field-group"><label class="field-label">Dirección</label><input name="address" class="field-control" value="${s.address || ''}"></div>
          <button type="submit" class="btn-primary" style="border-radius:99px;height:44px;">Guardar configuración</button>
        </form>
      </div>`;
      document.getElementById('adm-settings-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          await apiFetch('/api/settings', {
            method: 'PUT',
            body: JSON.stringify(Object.fromEntries(fd.entries()))
          });
          showToast('Configuración guardada');
        } catch (err) { showToast(err.message); }
      });
    });
  }
}

function openVehicleModal(vehicle, root) {
  editingVehicle = vehicle;
  const modal = document.getElementById('vehicle-modal');
  const form = document.getElementById('vehicle-form');
  const title = document.getElementById('vm-title');
  const preview = document.getElementById('vm-images-preview');
  if (!modal || !form) return;

  title.textContent = vehicle ? `Editar ${vehicle.brand} ${vehicle.model}` : 'Añadir vehículo';
  form.reset();

  let modalImages = vehicle ? (vehicle.images || []).map(i => ({ ...i })) : [];

  const fields = ['id', 'brand', 'model', 'version', 'year', 'price', 'mileage', 'transmission', 'fuel_type', 'body_type', 'drivetrain', 'engine', 'status', 'exterior_color', 'interior_color', 'description'];
  fields.forEach(f => {
    if (form.elements[f]) form.elements[f].value = vehicle ? (vehicle[f] ?? '') : (form.elements[f].defaultValue || '');
  });
  form.elements.featured.checked = Boolean(vehicle?.featured);

  function renderImgPreviews() {
    preview.innerHTML = modalImages.map((img, i) => `
      <div style="position:relative;width:104px;height:68px;border-radius:6px;overflow:hidden;border:2px solid ${img.is_primary ? '#ffe100' : 'var(--border-subtle)'};">
        <img src="${img.image_url}" style="width:100%;height:100%;object-fit:cover;">
        <button type="button" data-primary-idx="${i}" title="Marcar principal" style="position:absolute;bottom:2px;left:2px;background:rgba(0,0,0,.8);color:${img.is_primary ? '#ffe100' : '#fff'};font-size:10px;padding:2px 6px;border-radius:2px;">${img.is_primary ? 'Principal' : 'Fijar'}</button>
        <button type="button" data-del-idx="${i}" title="Quitar" style="position:absolute;top:2px;right:2px;background:rgba(0,0,0,.75);color:#fff;font-size:11px;padding:1px 5px;border-radius:4px;">&times;</button>
      </div>`).join('');

    preview.querySelectorAll('[data-primary-idx]').forEach(b => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.primaryIdx);
        modalImages.forEach((im, k) => { im.is_primary = k === idx; });
        renderImgPreviews();
      });
    });
    preview.querySelectorAll('[data-del-idx]').forEach(b => {
      b.addEventListener('click', () => {
        modalImages.splice(Number(b.dataset.delIdx), 1);
        if (modalImages.length && !modalImages.some(m => m.is_primary)) modalImages[0].is_primary = true;
        renderImgPreviews();
      });
    });
  }
  renderImgPreviews();

  const fileInput = document.getElementById('vm-file-input');
  fileInput.onchange = async () => {
    for (const file of Array.from(fileInput.files || [])) {
      const dataUrl = await new Promise(resolve => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.readAsDataURL(file);
      });
      try {
        const up = await apiFetch('/api/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) });
        modalImages.push({ image_url: up.url, is_primary: modalImages.length === 0 });
        renderImgPreviews();
      } catch (err) { showToast(err.message); }
    }
    fileInput.value = '';
  };

  document.getElementById('vm-add-url').onclick = () => {
    const inp = document.getElementById('vm-url-input');
    const url = inp.value.trim();
    if (!url) return;
    modalImages.push({ image_url: url, is_primary: modalImages.length === 0 });
    inp.value = '';
    renderImgPreviews();
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = Object.fromEntries(fd.entries());
    payload.year = Number(payload.year);
    payload.price = Number(payload.price);
    payload.mileage = Number(payload.mileage || 0);
    payload.featured = form.elements.featured.checked;
    payload.images = modalImages;

    try {
      if (vehicle) {
        await apiFetch(`/api/vehicles/${vehicle.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Vehículo actualizado');
      } else {
        await apiFetch('/api/vehicles', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Vehículo creado');
      }
      modal.classList.remove('open');
      await loadDashboard(root);
    } catch (err) {
      showToast(err.message);
    }
  };

  modal.classList.add('open');
}
