/**
 * INVENTARIO PAGE — Architectural Header, Sleek Filter Bar & 3-Column Luxury Cards
 * Preserves full focus on the homepage hero while elevating the inventory showroom.
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings } from '../app.js';
import { icons } from '../icons.js';
import { footerHTML } from './home.js';

const PAGE_SIZE = 9;
let allVehicles = [];
let filtered = [];
let currentPage = 1;

// Local SVG icons for filter bar (keeps icons.js untouched)
const localIcons = {
  car: (s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
  tag: (s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>`
};

export async function renderInventario() {
  const root = document.getElementById('app-root');
  root.innerHTML = `<div class="page-loading" style="padding-top:72px;"><div class="spinner"></div></div>`;

  try {
    const r = await apiFetch('/api/vehicles?sort=newest');
    allVehicles = r.vehicles || [];
  } catch {
    root.innerHTML = `<div class="page-section" style="padding-top:120px;text-align:center;">
      <p style="color:var(--text-secondary);">No fue posible cargar el inventario.</p>
      <button onclick="location.reload()" class="btn-secondary" style="margin-top:16px;">Reintentar</button>
    </div>`;
    return;
  }

  currentPage = 1;
  root.innerHTML = inventarioHTML() + footerHTML();

  const params = new URLSearchParams(location.search);
  applyURLParams(params);
  applyFilters();
  wireInventario(root);
}

function inventarioHTML() {
  const availableCount = allVehicles.filter(v => v.status === 'available').length;
  const brands = [...new Set(allVehicles.map(v => v.brand))].sort();
  const models = [...new Set(allVehicles.map(v => v.model))].sort();
  const bodies = [...new Set(allVehicles.map(v => v.body_type).filter(Boolean))].sort();
  const years = [...new Set(allVehicles.map(v => v.year))].sort((a, b) => b - a);

  return `
<div class="inv-page">
  <!-- RESTRAINED EDITORIAL HEADER -->
  <header class="inv-header">
    <div class="inv-hero-header">
      <div>
        <span class="inv-hero-kicker">The Collection · Apex Motors</span>
        <h1 class="inv-hero-title">Nuestro Inventario</h1>
        <p class="inv-hero-sub">
          <span class="inv-hero-sub-rule" aria-hidden="true"></span>
          <span>Unidades seleccionadas por ingeniería, historial verificado y presencia estética.</span>
        </p>
      </div>
      <div class="inv-hero-metrics">
        <div class="inv-hero-count" aria-label="${availableCount} vehículos disponibles">
          <span class="inv-hero-count-num tabular">${String(availableCount).padStart(2, '0')}</span>
          <span class="inv-hero-count-label">vehículos<br>disponibles</span>
        </div>
        <div class="inv-hero-count inv-hero-count--neutral" aria-label="${brands.length} marcas">
          <span class="inv-hero-count-num tabular">${String(brands.length).padStart(2, '0')}</span>
          <span class="inv-hero-count-label">marcas<br>curadas</span>
        </div>
      </div>
    </div>
  </header>

  <!-- HORIZONTAL FILTER BAR -->
  <section class="inv-filter-wrap" aria-label="Filtros del inventario">
    <div class="inv-filter-bar">
      <div class="inv-filter-cell" id="cell-q">
        <span class="inv-filter-icon">${icons.search(15)}</span>
        <input type="search" id="f-q" class="inv-filter-input" placeholder="Buscar por marca, modelo o año..." aria-label="Buscar por marca o modelo">
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-brand">
        <span class="inv-filter-icon">${icons.shield(14)}</span>
        <select id="f-brand" class="inv-filter-select" aria-label="Marca">
          <option value="">Marca</option>
          ${brands.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-model">
        <span class="inv-filter-icon">${localIcons.car(14)}</span>
        <select id="f-model" class="inv-filter-select" aria-label="Modelo">
          <option value="">Modelo</option>
          ${models.map(m => `<option value="${m}">${m}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-year">
        <span class="inv-filter-icon">${icons.calendar(14)}</span>
        <select id="f-year-min" class="inv-filter-select" aria-label="Año mínimo">
          <option value="">Año</option>
          ${years.map(y => `<option value="${y}">${y}+</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop inv-filter-cell--hide-tablet" id="cell-price">
        <span class="inv-filter-icon">${localIcons.tag(14)}</span>
        <select id="f-price-max" class="inv-filter-select" aria-label="Precio máximo">
          <option value="">Precio</option>
          ${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta $${p.toLocaleString()}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop inv-filter-cell--hide-tablet" id="cell-tx">
        <span class="inv-filter-icon">${icons.cog(14)}</span>
        <select id="f-tx" class="inv-filter-select" aria-label="Transmisión">
          <option value="">Transmisión</option>
          <option value="Automática">Automática</option>
          <option value="PDK">PDK</option>
          <option value="Steptronic">Steptronic</option>
          <option value="S Tronic">S Tronic</option>
          <option value="CVT">CVT</option>
          <option value="DCT">DCT</option>
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <button type="button" id="toggle-adv-btn" class="inv-more-btn" aria-expanded="false" aria-controls="adv-drawer">
        ${icons.sliders(15)}
        <span>Más filtros</span>
      </button>

      <button type="button" id="mobile-filter-btn" class="inv-mobile-filter-trigger" aria-label="Abrir filtros">
        ${icons.sliders(15)}
        <span>Filtros</span>
      </button>
    </div>

    <!-- EXPANDABLE SECONDARY FILTER PANEL -->
    <div class="inv-adv-panel" id="adv-drawer">
      <div class="field-group">
        <label class="field-label" for="f-body">Categoría</label>
        <select id="f-body" class="field-control">
          <option value="">Todas</option>
          ${bodies.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="f-mileage">Kilometraje máx.</label>
        <select id="f-mileage" class="field-control">
          <option value="">Sin límite</option>
          <option value="15000">Hasta 15,000 km</option>
          <option value="25000">Hasta 25,000 km</option>
          <option value="35000">Hasta 35,000 km</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="f-status">Estado</label>
        <select id="f-status" class="field-control">
          <option value="">Todos</option>
          <option value="available">Disponible</option>
          <option value="reserved">Reservado</option>
          <option value="sold">Vendido</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="sort-select">Ordenar por</label>
        <select id="sort-select" class="field-control">
          <option value="newest">Más recientes</option>
          <option value="price_asc">Menor precio</option>
          <option value="price_desc">Mayor precio</option>
          <option value="mileage_asc">Menor kilometraje</option>
          <option value="year_desc">Año más reciente</option>
        </select>
      </div>
      <button type="button" id="clear-filters-btn" class="btn-secondary" style="height:44px;padding:0 16px;display:none;">
        ${icons.close(14)} Limpiar
      </button>
    </div>

    <div class="inv-filter-meta">
      <p id="results-count" style="font-size:12.5px;color:var(--text-secondary);letter-spacing:.03em;" aria-live="polite"></p>
      <div class="filter-chips" id="active-chips"></div>
    </div>
  </section>

  <!-- MOBILE FILTER DRAWER -->
  <div class="inv-mobile-drawer-backdrop" id="inv-mobile-drawer" role="dialog" aria-modal="true" aria-label="Filtros de inventario">
    <div class="inv-mobile-drawer">
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:1px solid var(--border-subtle);">
        <strong style="font-family:var(--font-display);font-size:16px;font-weight:600;">Filtros</strong>
        <button type="button" id="inv-mobile-close" aria-label="Cerrar filtros" style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.08);display:grid;place-items:center;">
          ${icons.close(16)}
        </button>
      </div>

      <div class="field-group"><label class="field-label">Marca</label>
        <select data-sync="f-brand" class="field-control"><option value="">Todas</option>${brands.map(b => `<option value="${b}">${b}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Modelo</label>
        <select data-sync="f-model" class="field-control"><option value="">Todos</option>${models.map(m => `<option value="${m}">${m}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Año mínimo</label>
        <select data-sync="f-year-min" class="field-control"><option value="">Cualquiera</option>${years.map(y => `<option value="${y}">${y}+</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Precio máximo</label>
        <select data-sync="f-price-max" class="field-control"><option value="">Sin límite</option>${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta $${p.toLocaleString()}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Transmisión</label>
        <select data-sync="f-tx" class="field-control"><option value="">Todas</option><option value="Automática">Automática</option><option value="PDK">PDK</option><option value="Steptronic">Steptronic</option><option value="S Tronic">S Tronic</option><option value="CVT">CVT</option><option value="DCT">DCT</option></select>
      </div>
      <div class="field-group"><label class="field-label">Categoría</label>
        <select data-sync="f-body" class="field-control"><option value="">Todas</option>${bodies.map(b => `<option value="${b}">${b}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Kilometraje máx.</label>
        <select data-sync="f-mileage" class="field-control"><option value="">Sin límite</option><option value="15000">Hasta 15,000 km</option><option value="25000">Hasta 25,000 km</option><option value="35000">Hasta 35,000 km</option></select>
      </div>
      <div class="field-group"><label class="field-label">Estado</label>
        <select data-sync="f-status" class="field-control"><option value="">Todos</option><option value="available">Disponible</option><option value="reserved">Reservado</option><option value="sold">Vendido</option></select>
      </div>
      <div class="field-group"><label class="field-label">Ordenar por</label>
        <select data-sync="sort-select" class="field-control"><option value="newest">Más recientes</option><option value="price_asc">Menor precio</option><option value="price_desc">Mayor precio</option><option value="mileage_asc">Menor kilometraje</option><option value="year_desc">Año más reciente</option></select>
      </div>

      <div style="display:flex;gap:10px;margin-top:auto;padding-top:14px;">
        <button type="button" id="inv-mobile-clear" class="btn-secondary" style="flex:1;">Limpiar</button>
        <button type="button" id="inv-mobile-apply" class="btn-primary" style="flex:1;">Aplicar</button>
      </div>
    </div>
  </div>

  <!-- 3-COLUMN VEHICLE CATALOG -->
  <main class="inv-catalog-wrap">
    <div class="inv-catalog-grid" id="vehicle-grid" role="list" aria-label="Catálogo de vehículos"></div>

    <div class="empty-state" id="empty-state" style="display:none;" role="status">
      <div style="display:inline-grid;place-items:center;width:48px;height:48px;border:1px solid var(--border-strong);border-radius:50%;margin:0 auto 16px;color:var(--text-secondary);">
        ${icons.search(20)}
      </div>
      <p style="font-family:var(--font-display);font-size:20px;font-weight:500;">Sin coincidencias en el inventario</p>
      <p style="color:var(--text-secondary);font-size:14px;margin-top:8px;">Ajusta los criterios de búsqueda o restablece todos los filtros.</p>
      <button type="button" id="clear-filters-btn2" class="btn-secondary" style="margin-top:24px;">Restablecer filtros</button>
    </div>

    <div class="pagination-bar" id="pagination-bar" aria-label="Paginación"></div>
  </main>
</div>`;
}

/* ── Filtering & 3-Column Catalog ──────────────────────────────────────────── */
function getFilterValues() {
  const v = (id) => document.getElementById(id)?.value || '';
  return {
    q: v('f-q').toLowerCase().trim(),
    brand: v('f-brand'),
    model: v('f-model'),
    body_type: v('f-body'),
    transmission: v('f-tx'),
    yearMin: v('f-year-min') ? Number(v('f-year-min')) : 0,
    priceMax: v('f-price-max') ? Number(v('f-price-max')) : 0,
    mileageMax: v('f-mileage') ? Number(v('f-mileage')) : 0,
    status: v('f-status'),
    sort: v('sort-select') || 'newest'
  };
}

function updateActiveStates() {
  const map = [
    ['cell-q', 'f-q'],
    ['cell-brand', 'f-brand'],
    ['cell-model', 'f-model'],
    ['cell-year', 'f-year-min'],
    ['cell-price', 'f-price-max'],
    ['cell-tx', 'f-tx']
  ];
  map.forEach(([cellId, inputId]) => {
    const cell = document.getElementById(cellId);
    const input = document.getElementById(inputId);
    if (cell && input) {
      cell.classList.toggle('is-active', Boolean(input.value.trim()));
    }
  });
}

function applyFilters() {
  const f = getFilterValues();
  updateActiveStates();

  filtered = allVehicles.filter(v => {
    if (f.q && !`${v.brand} ${v.model} ${v.version} ${v.year} ${v.body_type} ${v.engine} ${v.exterior_color}`.toLowerCase().includes(f.q)) return false;
    if (f.brand && v.brand !== f.brand) return false;
    if (f.model && v.model !== f.model) return false;
    if (f.body_type && v.body_type !== f.body_type) return false;
    if (f.transmission && !v.transmission.toLowerCase().includes(f.transmission.toLowerCase())) return false;
    if (f.yearMin && v.year < f.yearMin) return false;
    if (f.priceMax && v.price > f.priceMax) return false;
    if (f.mileageMax && v.mileage > f.mileageMax) return false;
    if (f.status && v.status !== f.status) return false;
    return true;
  });

  if (f.sort === 'price_asc') filtered.sort((a, b) => a.price - b.price);
  else if (f.sort === 'price_desc') filtered.sort((a, b) => b.price - a.price);
  else if (f.sort === 'mileage_asc') filtered.sort((a, b) => a.mileage - b.mileage);
  else if (f.sort === 'year_desc') filtered.sort((a, b) => b.year - a.year || b.price - a.price);
  else filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  currentPage = 1;
  renderGrid();
  updateChips(f);
}

function renderGrid() {
  const grid = document.getElementById('vehicle-grid');
  const empty = document.getElementById('empty-state');
  const countEl = document.getElementById('results-count');
  const pagination = document.getElementById('pagination-bar');
  if (!grid) return;

  const total = filtered.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const page = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  if (countEl) countEl.textContent = `${total} ${total === 1 ? 'unidad encontrada' : 'unidades encontradas'}`;
  empty.style.display = total === 0 ? 'block' : 'none';
  grid.style.display = total === 0 ? 'none' : 'grid';

  grid.innerHTML = page.map(v => catalogCardHTML(v)).join('');

  pagination.innerHTML = '';
  if (totalPages > 1) {
    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement('button');
      btn.textContent = p;
      btn.className = p === currentPage ? 'btn-primary' : 'btn-secondary';
      btn.style.cssText = 'min-width:40px;height:40px;padding:0;';
      btn.setAttribute('aria-current', p === currentPage ? 'page' : 'false');
      btn.addEventListener('click', () => {
        currentPage = p;
        renderGrid();
        window.scrollTo({ top: 180, behavior: 'smooth' });
      });
      pagination.appendChild(btn);
    }
  }

  grid.querySelectorAll('[data-nav-to]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.pushState({}, '', el.dataset.navTo);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
  });

  if (window.IntersectionObserver) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.05 });
    grid.querySelectorAll('.reveal').forEach(el => obs.observe(el));
  } else {
    grid.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
  }
}

function catalogCardHTML(v) {
  const img = v.images?.[0]?.image_url || '';
  const statusLabel = getStatusLabel(v.status);
  const isSold = v.status === 'sold';
  const s = getSettings();
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model} ${v.version || ''}. ¿Podrían darme más información?`);

  return `
<article class="inv-card reveal" role="listitem">
  <a href="/inventario/${v.slug}" class="inv-card-media" data-nav-to="/inventario/${v.slug}">
    ${img
      ? `<img src="${img}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">`
      : `<div style="height:100%;display:grid;place-items:center;color:var(--text-muted);font-size:11px;letter-spacing:.12em;text-transform:uppercase;">Fotografía pendiente</div>`
    }
    ${v.featured ? `<span class="inv-card-featured">Selección</span>` : ''}
    <span class="inv-card-status inv-card-status--${v.status}">
      <span class="inv-status-dot" aria-hidden="true"></span>
      ${statusLabel}
    </span>
  </a>

  <div class="inv-card-body">
    <div class="inv-card-head">
      <div style="min-width:0;">
        <p class="inv-card-eyebrow">${v.brand} · ${v.year}</p>
        <h2 class="inv-card-title">
          <a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}">${v.model}</a>
        </h2>
        <p class="inv-card-version">${v.version || v.body_type}</p>
      </div>
      <div class="inv-card-price-wrap">
        <span class="inv-card-price tabular">${formatPrice(v.price)}</span>
        <span class="inv-card-price-line" aria-hidden="true"></span>
      </div>
    </div>

    <div class="inv-card-specs tabular">
      <span class="inv-card-spec">${icons.gauge(13)} ${formatMileage(v.mileage)}</span>
      <span class="inv-card-spec">${icons.cog(13)} ${v.transmission.split(' ')[0]}</span>
      <span class="inv-card-spec">${icons.fuel(13)} ${v.fuel_type}</span>
    </div>

    <div class="inv-card-footer">
      <a href="/inventario/${v.slug}" class="inv-card-explore" data-nav-to="/inventario/${v.slug}">
        Explorar unidad ${icons.arrowRight(14)}
      </a>
      ${!isSold ? `
        <a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="inv-card-wa" aria-label="Consultar ${v.brand} ${v.model} por WhatsApp">
          ${icons.whatsapp(13)} Consultar
        </a>` : `<span style="font-size:11px;color:var(--text-muted);letter-spacing:.08em;text-transform:uppercase;">Vendida</span>`}
    </div>
  </div>
</article>`;
}

function updateChips(f) {
  const chips = document.getElementById('active-chips');
  const clearBtn = document.getElementById('clear-filters-btn');
  if (!chips) return;

  const map = [
    ['q', f.q ? `"${f.q}"` : '', 'f-q'],
    ['brand', f.brand, 'f-brand'],
    ['model', f.model, 'f-model'],
    ['body_type', f.body_type, 'f-body'],
    ['priceMax', f.priceMax ? `Hasta $${f.priceMax.toLocaleString()}` : '', 'f-price-max'],
    ['yearMin', f.yearMin ? `${f.yearMin}+` : '', 'f-year-min'],
    ['transmission', f.transmission, 'f-tx'],
    ['mileageMax', f.mileageMax ? `<= ${f.mileageMax.toLocaleString()} km` : '', 'f-mileage'],
    ['status', f.status ? getStatusLabel(f.status) : '', 'f-status']
  ];

  const active = map.filter(([, val]) => Boolean(val));
  if (clearBtn) clearBtn.style.display = active.length ? 'inline-flex' : 'none';

  chips.innerHTML = active.map(([, val, id]) => `
    <span class="filter-chip">
      <span>${val}</span>
      <button type="button" data-clear-id="${id}" aria-label="Quitar filtro ${val}">${icons.close(12)}</button>
    </span>`).join('');

  chips.querySelectorAll('[data-clear-id]').forEach(b => {
    b.addEventListener('click', () => {
      const el = document.getElementById(b.dataset.clearId);
      if (el) el.value = '';
      applyFilters();
    });
  });
}

function applyURLParams(params) {
  const map = {
    brand: 'f-brand', model: 'f-model', body_type: 'f-body',
    transmission: 'f-tx', status: 'f-status', q: 'f-q',
    yearMin: 'f-year-min', priceMax: 'f-price-max', mileageMax: 'f-mileage'
  };
  for (const [k, id] of Object.entries(map)) {
    const val = params.get(k);
    const el = document.getElementById(id);
    if (val && el) el.value = val;
  }
}

function wireInventario(root) {
  const ids = ['f-q', 'f-brand', 'f-model', 'f-body', 'f-tx', 'f-year-min', 'f-price-max', 'f-mileage', 'f-status', 'sort-select'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', applyFilters);
    if (el.type === 'search') {
      let t;
      el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(applyFilters, 200); });
    }
  });

  const advBtn = document.getElementById('toggle-adv-btn');
  const advDrawer = document.getElementById('adv-drawer');
  advBtn?.addEventListener('click', () => {
    const open = advDrawer.classList.toggle('open');
    advBtn.classList.toggle('is-open', open);
    advBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Mobile drawer wiring
  const mobileBtn = document.getElementById('mobile-filter-btn');
  const mobileDrawer = document.getElementById('inv-mobile-drawer');
  const mobileClose = document.getElementById('inv-mobile-close');
  const mobileApply = document.getElementById('inv-mobile-apply');
  const mobileClear = document.getElementById('inv-mobile-clear');

  const syncToMobile = () => {
    root.querySelectorAll('[data-sync]').forEach(sel => {
      const target = document.getElementById(sel.dataset.sync);
      if (target) sel.value = target.value;
    });
  };
  const syncFromMobile = () => {
    root.querySelectorAll('[data-sync]').forEach(sel => {
      const target = document.getElementById(sel.dataset.sync);
      if (target) target.value = sel.value;
    });
  };
  const closeMobile = () => {
    mobileDrawer?.classList.remove('open');
    document.body.style.overflow = '';
  };

  mobileBtn?.addEventListener('click', () => {
    syncToMobile();
    mobileDrawer?.classList.add('open');
    document.body.style.overflow = 'hidden';
  });
  mobileClose?.addEventListener('click', closeMobile);
  mobileDrawer?.addEventListener('click', (e) => { if (e.target === mobileDrawer) closeMobile(); });
  mobileApply?.addEventListener('click', () => {
    syncFromMobile();
    applyFilters();
    closeMobile();
  });
  mobileClear?.addEventListener('click', () => {
    clearFilters();
    syncToMobile();
  });

  document.getElementById('clear-filters-btn')?.addEventListener('click', clearFilters);
  document.getElementById('clear-filters-btn2')?.addEventListener('click', clearFilters);
}

function clearFilters() {
  ['f-q', 'f-brand', 'f-model', 'f-body', 'f-tx', 'f-year-min', 'f-price-max', 'f-mileage', 'f-status'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  applyFilters();
}
