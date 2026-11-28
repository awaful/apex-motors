/**
 * INVENTARIO PAGE — Editorial Collection Header, Architectural Filter Bar & Asymmetric Showcase
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings } from '../app.js';
import { icons } from '../icons.js';
import { footerHTML } from './home.js';

const PAGE_SIZE = 9;
let allVehicles = [];
let filtered = [];
let currentPage = 1;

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

  const params = new URLSearchParams(location.search);
  currentPage = 1;
  root.innerHTML = inventarioHTML() + footerHTML();

  applyURLParams(params);
  applyFilters();
  wireInventario(root);
}

function inventarioHTML() {
  const availableCount = allVehicles.filter(v => v.status === 'available').length;
  const brandsCount = new Set(allVehicles.map(v => v.brand)).size;

  return `
<div class="page-shell">
  <!-- EDITORIAL COLLECTION HEADER -->
  <header class="collection-hero">
    <div class="collection-hero-inner">
      <div>
        <span class="eyebrow">The Collection · Apex Motors</span>
        <h1 class="display-title">Selección de Inventario</h1>
        <p class="section-lead" style="margin-top:16px;">
          Cada unidad es seleccionada por su ingeniería, historial verificado y presencia estética. Sin concesiones.
        </p>
      </div>
      <div class="collection-meta-block">
        <div class="collection-stat">
          <small>Disponibles</small>
          <strong class="tabular">${String(availableCount).padStart(2, '0')}</strong>
        </div>
        <div class="collection-stat">
          <small>Marcas</small>
          <strong class="tabular">${String(brandsCount).padStart(2, '0')}</strong>
        </div>
        <div class="collection-stat">
          <small>Inspección</small>
          <strong class="tabular">150 pts</strong>
        </div>
      </div>
    </div>
  </header>

  <!-- ARCHITECTURAL FILTER BAR -->
  <section class="filter-bar-wrap" aria-label="Filtros del inventario">
    <div class="filter-bar-inner">
      <div class="filter-primary-row">
        <div class="filter-search-cell" style="position:relative;">
          <span style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--text-secondary);pointer-events:none;">${icons.search(15)}</span>
          <input type="search" id="f-q" class="field-control" style="padding-left:38px;" placeholder="Buscar marca, modelo o año..." aria-label="Buscar vehículo">
        </div>

        <select id="f-brand" class="field-control" aria-label="Marca">
          <option value="">Todas las marcas</option>
          ${[...new Set(allVehicles.map(v => v.brand))].sort().map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>

        <select id="f-body" class="field-control" aria-label="Categoría">
          <option value="">Categoría</option>
          ${[...new Set(allVehicles.map(v => v.body_type))].sort().map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>

        <select id="f-price-max" class="field-control" aria-label="Precio máximo">
          <option value="">Precio máx.</option>
          ${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta USD $${p.toLocaleString()}</option>`).join('')}
        </select>

        <select id="sort-select" class="field-control" aria-label="Ordenar por">
          <option value="newest">Más recientes</option>
          <option value="price_asc">Menor precio</option>
          <option value="price_desc">Mayor precio</option>
          <option value="mileage_asc">Menor kilometraje</option>
          <option value="year_desc">Año más reciente</option>
        </select>

        <button type="button" id="toggle-adv-btn" class="btn-secondary" style="height:44px;padding:0 16px;" aria-expanded="false" aria-controls="adv-drawer">
          ${icons.sliders(15)}
          <span>Avanzados</span>
        </button>

        <button type="button" id="clear-filters-btn" class="btn-secondary" style="height:44px;padding:0 14px;display:none;" aria-label="Limpiar filtros">
          ${icons.close(15)}
        </button>
      </div>

      <!-- EXPANDABLE ADVANCED DRAWER -->
      <div class="filter-advanced-drawer" id="adv-drawer">
        <div class="field-group">
          <label class="field-label" for="f-model">Modelo</label>
          <select id="f-model" class="field-control">
            <option value="">Todos los modelos</option>
            ${[...new Set(allVehicles.map(v => v.model))].sort().map(m => `<option value="${m}">${m}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="f-year-min">Año mínimo</label>
          <select id="f-year-min" class="field-control">
            <option value="">Cualquier año</option>
            ${[2024, 2023, 2022, 2021, 2020].map(y => `<option value="${y}">${y}+</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="f-tx">Transmisión</label>
          <select id="f-tx" class="field-control">
            <option value="">Todas</option>
            <option value="Automática">Automática</option>
            <option value="PDK">PDK</option>
            <option value="Steptronic">Steptronic</option>
            <option value="CVT">CVT</option>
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
      </div>

      <!-- STATUS & ACTIVE CHIPS -->
      <div class="filter-status-row">
        <p id="results-count" style="font-size:12.5px;color:var(--text-secondary);letter-spacing:.04em;" aria-live="polite"></p>
        <div class="filter-chips" id="active-chips"></div>
      </div>
    </div>
  </section>

  <!-- EDITORIAL SHOWCASE -->
  <main class="page-section" style="padding-top:48px;padding-bottom:96px;">
    <div class="editorial-grid" id="vehicle-grid" role="list" aria-label="Unidades disponibles"></div>

    <div class="empty-state" id="empty-state" style="display:none;" role="status">
      <div style="display:inline-grid;place-items:center;width:48px;height:48px;border:1px solid var(--border-strong);border-radius:50%;margin:0 auto 16px;color:var(--text-secondary);">
        ${icons.search(20)}
      </div>
      <p style="font-family:var(--font-display);font-size:20px;font-weight:500;">Sin coincidencias en la colección</p>
      <p style="color:var(--text-secondary);font-size:14px;margin-top:8px;">Ajusta los criterios de búsqueda o restablece todos los filtros.</p>
      <button id="clear-filters-btn2" class="btn-secondary" style="margin-top:24px;">Restablecer filtros</button>
    </div>

    <div class="pagination-bar" id="pagination-bar" aria-label="Paginación"></div>
  </main>
</div>`;
}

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

function applyFilters() {
  const f = getFilterValues();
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

  grid.innerHTML = page.map((v, idx) => unitTileHTML(v, currentPage === 1 && idx === 0 && page.length > 1)).join('');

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
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.06 });
    grid.querySelectorAll('.reveal').forEach(el => obs.observe(el));
  }
}

function unitTileHTML(v, isLead) {
  const img = v.images?.[0]?.image_url || '';
  const statusLabel = getStatusLabel(v.status);
  const isSold = v.status === 'sold';
  const s = getSettings();
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model} ${v.version || ''}. ¿Podrían darme más información?`);

  return `
<article class="unit-tile ${isLead ? 'unit-tile--lead' : ''} reveal" role="listitem">
  <a href="/inventario/${v.slug}" class="unit-media" data-nav-to="/inventario/${v.slug}">
    ${img
      ? `<img src="${img}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">`
      : `<div style="height:100%;display:grid;place-items:center;color:var(--text-muted);font-size:11px;letter-spacing:.12em;text-transform:uppercase;">Fotografía pendiente</div>`
    }
    <div class="unit-media-overlay">
      <span class="status-badge status-${v.status}"><span class="status-dot"></span>${statusLabel}</span>
      ${v.featured ? `<span class="unit-featured-tag">Selección</span>` : ''}
    </div>
  </a>
  <div class="unit-content">
    <div class="unit-head">
      <div>
        <p class="unit-brand">${v.brand} · ${v.year}</p>
        <h2 class="unit-title"><a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}">${v.model}</a></h2>
        <p class="unit-version">${v.version || v.body_type}</p>
      </div>
      <p class="unit-price tabular">${formatPrice(v.price)}</p>
    </div>

    ${isLead && v.description ? `<p style="color:var(--text-secondary);font-size:14px;line-height:1.65;">${v.description}</p>` : ''}

    <div class="unit-specs-strip tabular">
      <span class="unit-spec-chip">${icons.gauge(14)} ${formatMileage(v.mileage)}</span>
      <span class="unit-spec-chip">${icons.cog(14)} ${v.transmission.split(' ')[0]}</span>
      <span class="unit-spec-chip">${icons.fuel(14)} ${v.fuel_type}</span>
      ${isLead && v.drivetrain ? `<span class="unit-spec-chip">${icons.compass(14)} ${v.drivetrain}</span>` : ''}
    </div>

    <div class="unit-actions">
      <a href="/inventario/${v.slug}" class="btn-ghost-link" data-nav-to="/inventario/${v.slug}">
        Explorar unidad ${icons.arrowRight(14)}
      </a>
      ${!isSold ? `
        <a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="unit-wa-btn" aria-label="Consultar ${v.brand} ${v.model} por WhatsApp">
          ${icons.whatsapp(14)} Consultar
        </a>` : `<span style="font-size:11.5px;color:var(--text-muted);letter-spacing:.08em;text-transform:uppercase;">Unidad vendida</span>`}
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

  chips.innerHTML = active.map(([k, val, id]) => `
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

function wireInventario() {
  const ids = ['f-q', 'f-brand', 'f-model', 'f-body', 'f-tx', 'f-year-min', 'f-price-max', 'f-mileage', 'f-status', 'sort-select'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', applyFilters);
    if (el.type === 'search') {
      let t;
      el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(applyFilters, 220); });
    }
  });

  const advBtn = document.getElementById('toggle-adv-btn');
  const advDrawer = document.getElementById('adv-drawer');
  advBtn?.addEventListener('click', () => {
    const open = advDrawer.classList.toggle('open');
    advBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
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
