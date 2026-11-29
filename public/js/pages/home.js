/**
 * HOME PAGE — Single-Page Scroll Experience
 * Preserves Cinematic Hero Carousel + Editorial Below-Hero + Transparent Inventory +
 * Financiamiento + Nosotros + Contacto + Footer.
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings } from '../app.js';
import { initHeroCarousel } from '../heroCarousel.js';
import { icons } from '../icons.js';

const localIcons = {
  car: (s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
  tag: (s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>`,
  camera: (s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`
};

export async function renderHome() {
  const root = document.getElementById('app-root');
  root.innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;

  let allVehicles = [];
  try {
    const r = await apiFetch('/api/vehicles?sort=newest');
    allVehicles = r.vehicles || [];
  } catch {}

  const featuredVehicles = allVehicles.filter(v => v.featured);
  const heroSlides = (featuredVehicles.length >= 3 ? featuredVehicles : allVehicles).slice(0, 6);
  const featuredCards = (featuredVehicles.length >= 3 ? featuredVehicles : allVehicles).slice(0, 6);
  const settings = getSettings();

  root.innerHTML =
    heroHTML(heroSlides) +
    quickSearchHTML() +
    featuredHTML(featuredCards) +
    brandsHTML() +
    inventarioSectionHTML(allVehicles) +
    statsHTML() +
    financiamientoSectionHTML() +
    nosotrosSectionHTML() +
    contactoSectionHTML(settings) +
    footerHTML();

  let cleanup = null;
  const heroStage = root.querySelector('.hero-stage');
  if (heroStage && heroSlides.length) {
    cleanup = initHeroCarousel(heroStage, heroSlides, {
      onSelectVehicle: (slug) => {
        window.history.pushState({}, '', '/inventario/' + slug);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    });
    requestAnimationFrame(() => heroStage.classList.remove('pending'));
  }

  const invCtrl = wireInventorySection(root, allVehicles);

  root.querySelector('#quick-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const map = {
      brand: 'f-brand-home',
      body_type: 'f-body-home',
      yearMin: 'f-year-min-home',
      priceMax: 'f-price-max-home',
      transmission: 'f-tx-home'
    };
    invCtrl.clearFilters(false);
    for (const [k, id] of Object.entries(map)) {
      const val = fd.get(k);
      const el = document.getElementById(id);
      if (el && val && val !== 'all') el.value = val;
    }
    invCtrl.applyFilters();
    document.getElementById('inventario')?.scrollIntoView({ behavior: 'smooth' });
  });

  wireVehicleCards(root);
  wireBrandFilter(root, invCtrl);
  wireCalculator(root);
  wireFinForm(root);
  wireContactForm(root);
  wireScrollReveal(root);

  if (location.hash) {
    const target = document.querySelector(location.hash);
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 120);
    }
  }

  return cleanup;
}

function wireVehicleCards(root) {
  root.querySelectorAll('[data-nav-to]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.pushState({}, '', el.dataset.navTo);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
  });
}

function wireBrandFilter(root, invCtrl) {
  root.querySelectorAll('.brand-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const brandEl = document.getElementById('f-brand-home');
      invCtrl.clearFilters(false);
      if (brandEl) brandEl.value = btn.dataset.brand;
      invCtrl.applyFilters();
      document.getElementById('inventario')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function wireScrollReveal(root) {
  if (!window.IntersectionObserver) return;
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
  }, { threshold: 0.07 });
  root.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

function heroHTML(slides) {
  if (!slides.length) return `<div style="height:100vh;background:#0d0d0f;"></div>`;
  const first = slides[0];
  return `
<section id="inicio" class="hero-stage pending tier-wide" role="region" aria-roledescription="carousel" aria-label="Vehículos destacados" style="background:${first.hero_color || '#1a2332'}">
  <div class="hero-dots-grid" aria-hidden="true"></div>
  <h1 class="hero-word" aria-label="Ride Out">
    <span class="sr-only">Ride Out</span>
    <svg viewBox="0 0 1357 198.5" preserveAspectRatio="none" overflow="visible" aria-hidden="true">
      <text x="0" y="198.5" font-size="195" font-weight="600" fill="rgba(255,255,255,0.90)" font-family="Manrope,Inter,sans-serif" letter-spacing="-4">RIDE OUT</text>
    </svg>
  </h1>
  <canvas class="hero-canvas" aria-hidden="true"></canvas>
  <div class="hero-drag-surface" aria-hidden="true" role="presentation"></div>

  <button class="hero-arrow prev" aria-label="Vehículo anterior" style="left:229px;top:433px;width:36px;height:36px;">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M15 8H1.6M7 2.4 1.4 8 7 13.6"/>
    </svg>
  </button>
  <button class="hero-arrow next" aria-label="Vehículo siguiente" style="left:1197px;top:433px;width:36px;height:36px;">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M1 8h13.4M9 2.4 14.6 8 9 13.6"/>
    </svg>
  </button>

  <div class="hero-dots" aria-label="Posición en el carrusel" style="bottom:200px;"></div>

  <section class="hero-panel" aria-labelledby="hero-panel-title">
    <div class="hero-panel-head">
      <div class="hero-panel-title-wrap">
        <h2 class="hero-panel-title" id="hero-panel-title">${first.brand} ${first.model}</h2>
        <span class="hero-panel-subtitle">${first.year} · ${first.version || first.body_type}</span>
      </div>
      <a href="/inventario/${first.slug}" class="hero-panel-cta" data-nav-to="/inventario/${first.slug}">Ver Vehículo</a>
    </div>
    <ul class="hero-spec-list" aria-label="Especificaciones del vehículo">
      <li class="hero-spec-item row-first">
        <svg class="hero-spec-icon" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 20.5S2 13.4 2 8.6a8 8 0 0 1 16 0c0 4.8-8 11.9-8 11.9z"/><path d="M10 11.5V2.8"/></svg>
        <dl class="hero-spec-dl"><dt>Precio</dt><dd data-spec="price">${formatPrice(first.price)}</dd></dl>
      </li>
      <li class="hero-spec-item">
        <svg class="hero-spec-icon" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 11.5V2.8a8.7 8.7 0 1 1-6.6 3z"/></svg>
        <dl class="hero-spec-dl"><dt>Kilometraje</dt><dd data-spec="mileage">${formatMileage(first.mileage)}</dd></dl>
      </li>
      <li class="hero-spec-item">
        <svg class="hero-spec-icon" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.2 2h7.3l-2.4 6.6h5.2L6.8 20.4l2.1-7.8H3.3z"/></svg>
        <dl class="hero-spec-dl"><dt>Transmisión</dt><dd data-spec="transmission">${first.transmission}</dd></dl>
      </li>
      <li class="hero-spec-item">
        <svg class="hero-spec-icon" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="11" r="2"/><path d="M10 9C6 7 6.2 2.6 9.4 2.4c3.4-.2 3.5 4 .6 6.6zM12 11c2-4 6.4-3.8 6.6-.6.2 3.4-4 3.5-6.6.6z"/></svg>
        <dl class="hero-spec-dl"><dt>Combustible</dt><dd data-spec="fuel">${first.fuel_type}</dd></dl>
      </li>
      <li class="hero-spec-item">
        <svg class="hero-spec-icon" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8.6 14.4-6-7.3 4.6-3.8 3.8 4.6 3.8-4.6 4.6 3.8-6 7.3"/><circle cx="11" cy="15.8" r="3.6"/></svg>
        <dl class="hero-spec-dl"><dt>Motor</dt><dd data-spec="engine">${first.engine || 'Turbo'}</dd></dl>
      </li>
      <li class="hero-spec-item">
        <svg class="hero-spec-icon" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.4 12.2V5.6A3.6 3.6 0 0 1 9 2h2a3.6 3.6 0 0 1 3.6 3.6v6.6"/><path d="M5.4 12.2h9.2l2 3.2a1.5 1.5 0 0 1-1.3 2.3H4.7a1.5 1.5 0 0 1-1.3-2.3z"/></svg>
        <dl class="hero-spec-dl"><dt>Tracción</dt><dd data-spec="drivetrain">${first.drivetrain}</dd></dl>
      </li>
    </ul>
  </section>

  <p class="sr-only hero-live" aria-live="polite" id="hero-live"></p>
</section>`;
}

function quickSearchHTML() {
  return `
<section class="quick-search-section" aria-label="Búsqueda rápida de vehículos">
  <form id="quick-search-form" class="quick-search-form" novalidate>
    <div class="field-group">
      <label class="field-label" for="qs-brand">Marca</label>
      <select class="field-control" id="qs-brand" name="brand">
        <option value="all">Todas las marcas</option>
        <option>Mercedes-Benz</option><option>BMW</option><option>Porsche</option>
        <option>Land Rover</option><option>Audi</option><option>Toyota</option>
        <option>Lexus</option><option>Ford</option><option>Honda</option><option>Hyundai</option>
      </select>
    </div>
    <div class="field-group">
      <label class="field-label" for="qs-body">Categoría</label>
      <select class="field-control" id="qs-body" name="body_type">
        <option value="all">Todas</option>
        <option>SUV</option><option>Todo Terreno</option><option>Sedán</option><option>Coupé</option>
      </select>
    </div>
    <div class="field-group">
      <label class="field-label" for="qs-year">Año mín.</label>
      <select class="field-control" id="qs-year" name="yearMin">
        <option value="">Cualquier año</option>
        <option value="2023">2023+</option><option value="2022">2022+</option>
        <option value="2021">2021+</option><option value="2020">2020+</option>
      </select>
    </div>
    <div class="field-group">
      <label class="field-label" for="qs-pmin">Precio mín.</label>
      <select class="field-control" id="qs-pmin" name="priceMin">
        <option value="">Sin mínimo</option>
        <option value="30000">USD $30,000</option><option value="50000">USD $50,000</option>
        <option value="70000">USD $70,000</option>
      </select>
    </div>
    <div class="field-group">
      <label class="field-label" for="qs-pmax">Precio máx.</label>
      <select class="field-control" id="qs-pmax" name="priceMax">
        <option value="">Sin máximo</option>
        <option value="50000">USD $50,000</option><option value="70000">USD $70,000</option>
        <option value="90000">USD $90,000</option>
      </select>
    </div>
    <div class="field-group">
      <label class="field-label" for="qs-tx">Transmisión</label>
      <select class="field-control" id="qs-tx" name="transmission">
        <option value="all">Todas</option>
        <option value="Automática">Automática</option>
        <option value="PDK">PDK</option>
      </select>
    </div>
    <div class="quick-search-submit">
      <button type="submit" class="btn-primary">
        ${icons.search(15)}
        Explorar inventario
      </button>
    </div>
  </form>
</section>`;
}

function editorialUnitHTML(v) {
  const img = v.images?.[0]?.image_url || '';
  const statusLabel = getStatusLabel(v.status);
  const s = getSettings();
  const isSold = v.status === 'sold';
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model} ${v.version || ''}. ¿Podrían darme más información?`);

  return `
<article class="unit-tile reveal" role="listitem">
  <a href="/inventario/${v.slug}" class="unit-media" data-nav-to="/inventario/${v.slug}">
    ${img ? `<img src="${img}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">` : `<div style="height:100%;display:grid;place-items:center;color:var(--text-muted);font-size:12px;letter-spacing:.1em;text-transform:uppercase;">Fotografía pendiente</div>`}
    <div class="unit-media-overlay">
      <span class="status-badge status-${v.status}"><span class="status-dot"></span>${statusLabel}</span>
    </div>
  </a>
  <div class="unit-content">
    <div class="unit-head">
      <div>
        <p class="unit-brand">${v.brand} · ${v.year}</p>
        <h3 class="unit-title"><a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}">${v.model}</a></h3>
        <p class="unit-version">${v.version || v.body_type}</p>
      </div>
      <p class="unit-price tabular">${formatPrice(v.price)}</p>
    </div>
    <div class="unit-specs-strip tabular">
      <span class="unit-spec-chip">${icons.gauge(14)} ${formatMileage(v.mileage)}</span>
      <span class="unit-spec-chip">${icons.cog(14)} ${v.transmission.split(' ')[0]}</span>
      <span class="unit-spec-chip">${icons.fuel(14)} ${v.fuel_type}</span>
    </div>
    <div class="unit-actions">
      <a href="/inventario/${v.slug}" class="btn-ghost-link" data-nav-to="/inventario/${v.slug}">
        Explorar unidad ${icons.arrowRight(14)}
      </a>
      ${!isSold ? `<a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="unit-wa-btn" aria-label="Consultar por WhatsApp">${icons.whatsapp(14)} Consultar</a>` : ''}
    </div>
  </div>
</article>`;
}

function featuredHTML(vehicles) {
  if (!vehicles.length) return '';
  return `
<section style="background:var(--bg-void);">
  <div class="page-section">
    <div class="section-header reveal">
      <div>
        <span class="eyebrow">Curaduría del Showroom</span>
        <h2 class="section-title">Unidades Destacadas</h2>
        <p class="section-lead" style="margin-top:10px;">Selección privada de vehículos inspeccionados bajo estándares de fabricante.</p>
      </div>
      <a href="#inventario" class="btn-ghost-link" data-scroll="inventario">
        Ver colección completa ${icons.arrowRight(14)}
      </a>
    </div>
    <div class="editorial-grid" role="list" aria-label="Unidades destacadas">
      ${vehicles.slice(0, 4).map(editorialUnitHTML).join('')}
    </div>
  </div>
</section>`;
}

function brandsHTML() {
  const brands = [
    { name: 'Mercedes-Benz', code: 'MB' },
    { name: 'BMW', code: 'BMW' },
    { name: 'Porsche', code: 'POR' },
    { name: 'Land Rover', code: 'JLR' },
    { name: 'Audi', code: 'AUD' },
    { name: 'Toyota', code: 'TYT' },
    { name: 'Lexus', code: 'LEX' },
    { name: 'Ford', code: 'FRD' },
  ];
  return `
<section style="background:var(--bg-gallery);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
  <div class="page-section" style="padding-top:64px;padding-bottom:64px;">
    <div class="section-header reveal" style="margin-bottom:32px;">
      <div>
        <span class="eyebrow">Fabricantes</span>
        <h2 class="section-title">Explorar por marca</h2>
      </div>
    </div>
    <div class="reveal" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:1px;background:var(--border-subtle);border:1px solid var(--border-subtle);" role="list">
      ${brands.map(b => `
        <button class="brand-btn" data-brand="${b.name}" role="listitem"
          style="background:var(--bg-void);padding:26px 14px;display:flex;flex-direction:column;align-items:flex-start;gap:14px;transition:background-color .2s ease;text-align:left;"
          onmouseover="this.style.backgroundColor='var(--bg-elevated)'"
          onmouseout="this.style.backgroundColor='var(--bg-void)'">
          <span style="font-size:10px;font-weight:600;letter-spacing:.18em;color:var(--accent-warm);">${b.code}</span>
          <span style="font-family:var(--font-display);font-size:15px;font-weight:500;color:#fff;">${b.name}</span>
        </button>`).join('')}
    </div>
  </div>
</section>`;
}

/* ============================================================================
   INVENTARIO SECTION (TRANSPARENT GLASSMORPHISM)
   ============================================================================ */
function inventarioSectionHTML(allVehicles) {
  const availableCount = allVehicles.filter(v => v.status === 'available').length;
  const brands = [...new Set(allVehicles.map(v => v.brand))].sort();
  const models = [...new Set(allVehicles.map(v => v.model))].sort();
  const bodies = [...new Set(allVehicles.map(v => v.body_type).filter(Boolean))].sort();
  const years = [...new Set(allVehicles.map(v => v.year))].sort((a, b) => b - a);

  return `
<section id="inventario" class="inv-section inv-page" aria-label="Inventario de vehículos">
  <header class="inv-header">
    <div class="inv-hero-header">
      <div>
        <span class="inv-hero-kicker">The Collection · Apex Motors</span>
        <h2 class="inv-hero-title">Nuestro Inventario</h2>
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

  <div class="inv-filter-wrap" aria-label="Filtros del inventario">
    <div class="inv-filter-bar">
      <div class="inv-filter-cell" id="cell-q-home">
        <span class="inv-filter-icon">${icons.search(15)}</span>
        <input type="search" id="f-q-home" class="inv-filter-input" placeholder="Buscar por marca, modelo o año..." aria-label="Buscar por marca o modelo">
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-brand-home">
        <span class="inv-filter-icon">${icons.shield(14)}</span>
        <select id="f-brand-home" class="inv-filter-select" aria-label="Marca">
          <option value="">Marca</option>
          ${brands.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-model-home">
        <span class="inv-filter-icon">${localIcons.car(14)}</span>
        <select id="f-model-home" class="inv-filter-select" aria-label="Modelo">
          <option value="">Modelo</option>
          ${models.map(m => `<option value="${m}">${m}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-year-home">
        <span class="inv-filter-icon">${icons.calendar(14)}</span>
        <select id="f-year-min-home" class="inv-filter-select" aria-label="Año mínimo">
          <option value="">Año</option>
          ${years.map(y => `<option value="${y}">${y}+</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop inv-filter-cell--hide-tablet" id="cell-price-home">
        <span class="inv-filter-icon">${localIcons.tag(14)}</span>
        <select id="f-price-max-home" class="inv-filter-select" aria-label="Precio máximo">
          <option value="">Precio</option>
          ${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta $${p.toLocaleString()}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop inv-filter-cell--hide-tablet" id="cell-tx-home">
        <span class="inv-filter-icon">${icons.cog(14)}</span>
        <select id="f-tx-home" class="inv-filter-select" aria-label="Transmisión">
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

      <button type="button" id="toggle-adv-btn-home" class="inv-more-btn" aria-expanded="false" aria-controls="adv-drawer-home">
        ${icons.sliders(15)}
        <span>Más filtros</span>
      </button>

      <button type="button" id="mobile-filter-btn-home" class="inv-mobile-filter-trigger" aria-label="Abrir filtros">
        ${icons.sliders(15)}
        <span>Filtros</span>
      </button>
    </div>

    <div class="inv-adv-panel" id="adv-drawer-home">
      <div class="field-group">
        <label class="field-label" for="f-body-home">Categoría</label>
        <select id="f-body-home" class="field-control">
          <option value="">Todas</option>
          ${bodies.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="f-mileage-home">Kilometraje máx.</label>
        <select id="f-mileage-home" class="field-control">
          <option value="">Sin límite</option>
          <option value="15000">Hasta 15,000 km</option>
          <option value="25000">Hasta 25,000 km</option>
          <option value="35000">Hasta 35,000 km</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="f-status-home">Estado</label>
        <select id="f-status-home" class="field-control">
          <option value="">Todos</option>
          <option value="available">Disponible</option>
          <option value="reserved">Reservado</option>
          <option value="sold">Vendido</option>
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="sort-select-home">Ordenar por</label>
        <select id="sort-select-home" class="field-control">
          <option value="newest">Más recientes</option>
          <option value="price_asc">Menor precio</option>
          <option value="price_desc">Mayor precio</option>
          <option value="mileage_asc">Menor kilometraje</option>
          <option value="year_desc">Año más reciente</option>
        </select>
      </div>
      <button type="button" id="clear-filters-btn-home" class="btn-secondary" style="height:44px;padding:0 16px;display:none;">
        ${icons.close(14)} Limpiar
      </button>
    </div>

    <div class="inv-filter-meta">
      <p id="results-count-home" style="font-size:12.5px;color:var(--text-secondary);letter-spacing:.03em;" aria-live="polite"></p>
      <div class="filter-chips" id="active-chips-home"></div>
    </div>
  </div>

  <div class="inv-mobile-drawer-backdrop" id="inv-mobile-drawer-home" role="dialog" aria-modal="true" aria-label="Filtros de inventario">
    <div class="inv-mobile-drawer">
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:1px solid var(--border-subtle);">
        <strong style="font-family:var(--font-display);font-size:16px;font-weight:600;">Filtros</strong>
        <button type="button" id="inv-mobile-close-home" aria-label="Cerrar filtros" style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.08);display:grid;place-items:center;">
          ${icons.close(16)}
        </button>
      </div>
      <div class="field-group"><label class="field-label">Marca</label>
        <select data-sync-home="f-brand-home" class="field-control"><option value="">Todas</option>${brands.map(b => `<option value="${b}">${b}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Modelo</label>
        <select data-sync-home="f-model-home" class="field-control"><option value="">Todos</option>${models.map(m => `<option value="${m}">${m}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Año mínimo</label>
        <select data-sync-home="f-year-min-home" class="field-control"><option value="">Cualquiera</option>${years.map(y => `<option value="${y}">${y}+</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Precio máximo</label>
        <select data-sync-home="f-price-max-home" class="field-control"><option value="">Sin límite</option>${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta $${p.toLocaleString()}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Transmisión</label>
        <select data-sync-home="f-tx-home" class="field-control"><option value="">Todas</option><option value="Automática">Automática</option><option value="PDK">PDK</option><option value="Steptronic">Steptronic</option><option value="S Tronic">S Tronic</option><option value="CVT">CVT</option><option value="DCT">DCT</option></select>
      </div>
      <div class="field-group"><label class="field-label">Categoría</label>
        <select data-sync-home="f-body-home" class="field-control"><option value="">Todas</option>${bodies.map(b => `<option value="${b}">${b}</option>`).join('')}</select>
      </div>
      <div class="field-group"><label class="field-label">Kilometraje máx.</label>
        <select data-sync-home="f-mileage-home" class="field-control"><option value="">Sin límite</option><option value="15000">Hasta 15,000 km</option><option value="25000">Hasta 25,000 km</option><option value="35000">Hasta 35,000 km</option></select>
      </div>
      <div class="field-group"><label class="field-label">Estado</label>
        <select data-sync-home="f-status-home" class="field-control"><option value="">Todos</option><option value="available">Disponible</option><option value="reserved">Reservado</option><option value="sold">Vendido</option></select>
      </div>
      <div class="field-group"><label class="field-label">Ordenar por</label>
        <select data-sync-home="sort-select-home" class="field-control"><option value="newest">Más recientes</option><option value="price_asc">Menor precio</option><option value="price_desc">Mayor precio</option><option value="mileage_asc">Menor kilometraje</option><option value="year_desc">Año más reciente</option></select>
      </div>
      <div style="display:flex;gap:10px;margin-top:auto;padding-top:14px;">
        <button type="button" id="inv-mobile-clear-home" class="btn-secondary" style="flex:1;">Limpiar</button>
        <button type="button" id="inv-mobile-apply-home" class="btn-primary" style="flex:1;">Aplicar</button>
      </div>
    </div>
  </div>

  <div class="inv-catalog-wrap" style="padding-bottom:12px;">
    <div class="inv-catalog-grid" id="vehicle-grid-home" role="list" aria-label="Catálogo de vehículos"></div>

    <div class="empty-state" id="empty-state-home" style="display:none;" role="status">
      <div style="display:inline-grid;place-items:center;width:48px;height:48px;border:1px solid var(--border-strong);border-radius:50%;margin:0 auto 16px;color:var(--text-secondary);">
        ${icons.search(20)}
      </div>
      <p style="font-family:var(--font-display);font-size:20px;font-weight:500;">Sin coincidencias en el inventario</p>
      <p style="color:var(--text-secondary);font-size:14px;margin-top:8px;">Ajusta los criterios de búsqueda o restablece todos los filtros.</p>
      <button type="button" id="clear-filters-btn2-home" class="btn-secondary" style="margin-top:24px;">Restablecer filtros</button>
    </div>

    <div class="pagination-bar" id="pagination-bar-home" aria-label="Paginación"></div>
  </div>
</section>`;
}

function catalogCardHTML(v, unitNum = 1) {
  const img = v.images?.[0]?.image_url || '';
  const photoCount = v.images?.length || 0;
  const statusLabel = getStatusLabel(v.status);
  const isSold = v.status === 'sold';
  const s = getSettings();
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model} ${v.version || ''}. ¿Podrían darme más información?`);
  const unitCode = `AM-${String(unitNum).padStart(2, '0')}`;
  const estPrincipal = Number(v.price || 0) * 0.8;
  const estRate = 0.01;
  const estMonthly = Math.ceil(estPrincipal * (estRate * Math.pow(1 + estRate, 60)) / (Math.pow(1 + estRate, 60) - 1));

  return `
<article class="apex-vmod reveal" role="listitem">
  <a href="/inventario/${v.slug}" class="apex-vmod-stage" data-nav-to="/inventario/${v.slug}" style="--stage-tint:${v.hero_color || '#1f2937'};">
    <div class="apex-vmod-ambient" aria-hidden="true"></div>
    ${img
      ? `<img class="apex-vmod-img" src="${img}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">`
      : `<div class="apex-vmod-empty">Fotografía pendiente</div>`
    }
    <div class="apex-vmod-scrim" aria-hidden="true"></div>

    <div class="apex-vmod-hud">
      <div class="apex-vmod-hud-left">
        <span class="apex-vmod-code tabular">${unitCode}</span>
        <span class="apex-vmod-sep" aria-hidden="true"></span>
        <span class="apex-vmod-cat">${v.body_type || 'Showroom'}</span>
      </div>
      <div class="apex-vmod-hud-right">
        ${photoCount > 1 ? `<span class="apex-vmod-photos tabular" title="${photoCount} fotografías">${localIcons.camera(12)} ${photoCount}</span>` : ''}
        <span class="apex-vmod-status apex-vmod-status--${v.status}">
          <span class="apex-vmod-status-dot" aria-hidden="true"></span>
          ${statusLabel}
        </span>
      </div>
    </div>

    <div class="apex-vmod-identity">
      <div class="apex-vmod-brand-row">
        <span class="apex-vmod-red-rule" aria-hidden="true"></span>
        <span class="apex-vmod-brand">${v.brand}</span>
      </div>
      <h3 class="apex-vmod-model">${v.model}</h3>
      <p class="apex-vmod-version">${v.version || v.body_type}</p>
    </div>
  </a>

  <div class="apex-vmod-telemetry tabular" aria-label="Especificaciones técnicas">
    <div class="apex-vmod-spec">
      <span class="apex-vmod-spec-label">${icons.calendar(12)} Año</span>
      <strong class="apex-vmod-spec-val">${v.year}</strong>
    </div>
    <div class="apex-vmod-spec">
      <span class="apex-vmod-spec-label">${icons.gauge(12)} Recorrido</span>
      <strong class="apex-vmod-spec-val">${formatMileage(v.mileage)}</strong>
    </div>
    <div class="apex-vmod-spec">
      <span class="apex-vmod-spec-label">${icons.cog(12)} Caja</span>
      <strong class="apex-vmod-spec-val">${v.transmission.split(' ')[0]}</strong>
    </div>
    <div class="apex-vmod-spec">
      <span class="apex-vmod-spec-label">${icons.fuel(12)} Energía</span>
      <strong class="apex-vmod-spec-val">${v.fuel_type}</strong>
    </div>
    <div class="apex-vmod-spec apex-vmod-spec--engine">
      <span class="apex-vmod-spec-label">${icons.zap(12)} Motor</span>
      <strong class="apex-vmod-spec-val">${v.engine || 'N/D'}</strong>
    </div>
  </div>

  <div class="apex-vmod-footer">
    <div class="apex-vmod-price-zone">
      <span class="apex-vmod-price-kicker">Precio de Showroom</span>
      <div class="apex-vmod-price-row tabular">
        <span class="apex-vmod-currency">USD</span>
        <strong class="apex-vmod-price">$${Number(v.price).toLocaleString('en-US')}</strong>
      </div>
      ${!isSold && v.price > 0
        ? `<p class="apex-vmod-finance tabular">Cuota est. desde <span>USD $${estMonthly.toLocaleString('en-US')}/mes</span></p>`
        : `<p class="apex-vmod-finance">Unidad no disponible</p>`}
    </div>

    <div class="apex-vmod-actions">
      <a href="/inventario/${v.slug}" class="apex-vmod-cta" data-nav-to="/inventario/${v.slug}">
        <span>Explorar</span>
        ${icons.arrowRight(14)}
      </a>
      ${!isSold ? `
        <a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="apex-vmod-wa" aria-label="Consultar ${v.brand} ${v.model} por WhatsApp">
          ${icons.whatsapp(14)}
          <span>Consultar</span>
        </a>` : ''}
    </div>
  </div>
</article>`;
}

function wireInventorySection(root, allVehicles) {
  const PAGE_SIZE = 9;
  let filtered = [];
  let currentPage = 1;

  const getFilterValues = () => {
    const v = (id) => document.getElementById(id)?.value || '';
    return {
      q: v('f-q-home').toLowerCase().trim(),
      brand: v('f-brand-home'),
      model: v('f-model-home'),
      body_type: v('f-body-home'),
      transmission: v('f-tx-home'),
      yearMin: v('f-year-min-home') ? Number(v('f-year-min-home')) : 0,
      priceMax: v('f-price-max-home') ? Number(v('f-price-max-home')) : 0,
      mileageMax: v('f-mileage-home') ? Number(v('f-mileage-home')) : 0,
      status: v('f-status-home'),
      sort: v('sort-select-home') || 'newest'
    };
  };

  const updateActiveStates = () => {
    const map = [
      ['cell-q-home', 'f-q-home'],
      ['cell-brand-home', 'f-brand-home'],
      ['cell-model-home', 'f-model-home'],
      ['cell-year-home', 'f-year-min-home'],
      ['cell-price-home', 'f-price-max-home'],
      ['cell-tx-home', 'f-tx-home']
    ];
    map.forEach(([cellId, inputId]) => {
      const cell = document.getElementById(cellId);
      const input = document.getElementById(inputId);
      if (cell && input) cell.classList.toggle('is-active', Boolean(input.value.trim()));
    });
  };

  const updateChips = (f) => {
    const chips = document.getElementById('active-chips-home');
    const clearBtn = document.getElementById('clear-filters-btn-home');
    if (!chips) return;

    const map = [
      ['q', f.q ? `"${f.q}"` : '', 'f-q-home'],
      ['brand', f.brand, 'f-brand-home'],
      ['model', f.model, 'f-model-home'],
      ['body_type', f.body_type, 'f-body-home'],
      ['priceMax', f.priceMax ? `Hasta $${f.priceMax.toLocaleString()}` : '', 'f-price-max-home'],
      ['yearMin', f.yearMin ? `${f.yearMin}+` : '', 'f-year-min-home'],
      ['transmission', f.transmission, 'f-tx-home'],
      ['mileageMax', f.mileageMax ? `<= ${f.mileageMax.toLocaleString()} km` : '', 'f-mileage-home'],
      ['status', f.status ? getStatusLabel(f.status) : '', 'f-status-home']
    ];

    const active = map.filter(([, val]) => Boolean(val));
    if (clearBtn) clearBtn.style.display = active.length ? 'inline-flex' : 'none';

    chips.innerHTML = active.map(([, val, id]) => `
      <span class="filter-chip">
        <span>${val}</span>
        <button type="button" data-clear-id-home="${id}" aria-label="Quitar filtro ${val}">${icons.close(12)}</button>
      </span>`).join('');

    chips.querySelectorAll('[data-clear-id-home]').forEach(b => {
      b.addEventListener('click', () => {
        const el = document.getElementById(b.dataset.clearIdHome);
        if (el) el.value = '';
        applyFilters();
      });
    });
  };

  const renderGrid = () => {
    const grid = document.getElementById('vehicle-grid-home');
    const empty = document.getElementById('empty-state-home');
    const countEl = document.getElementById('results-count-home');
    const pagination = document.getElementById('pagination-bar-home');
    if (!grid) return;

    const total = filtered.length;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const page = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    if (countEl) countEl.textContent = `${total} ${total === 1 ? 'unidad encontrada' : 'unidades encontradas'}`;
    if (empty) empty.style.display = total === 0 ? 'block' : 'none';
    grid.style.display = total === 0 ? 'none' : 'grid';

    grid.innerHTML = page.map((v, i) => catalogCardHTML(v, (currentPage - 1) * PAGE_SIZE + i + 1)).join('');

    if (pagination) {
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
            document.getElementById('inventario')?.scrollIntoView({ behavior: 'smooth' });
          });
          pagination.appendChild(btn);
        }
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
  };

  const applyFilters = () => {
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
  };

  const clearFilters = (runApply = true) => {
    ['f-q-home', 'f-brand-home', 'f-model-home', 'f-body-home', 'f-tx-home', 'f-year-min-home', 'f-price-max-home', 'f-mileage-home', 'f-status-home'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (runApply) applyFilters();
  };

  const params = new URLSearchParams(location.search);
  const urlMap = {
    brand: 'f-brand-home', model: 'f-model-home', body_type: 'f-body-home',
    transmission: 'f-tx-home', status: 'f-status-home', q: 'f-q-home',
    yearMin: 'f-year-min-home', priceMax: 'f-price-max-home', mileageMax: 'f-mileage-home'
  };
  for (const [k, id] of Object.entries(urlMap)) {
    const val = params.get(k);
    const el = document.getElementById(id);
    if (val && el) el.value = val;
  }

  const ids = ['f-q-home', 'f-brand-home', 'f-model-home', 'f-body-home', 'f-tx-home', 'f-year-min-home', 'f-price-max-home', 'f-mileage-home', 'f-status-home', 'sort-select-home'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', applyFilters);
    if (el.type === 'search') {
      let t;
      el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(applyFilters, 200); });
    }
  });

  const advBtn = document.getElementById('toggle-adv-btn-home');
  const advDrawer = document.getElementById('adv-drawer-home');
  advBtn?.addEventListener('click', () => {
    const open = advDrawer.classList.toggle('open');
    advBtn.classList.toggle('is-open', open);
    advBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  const mobileBtn = document.getElementById('mobile-filter-btn-home');
  const mobileDrawer = document.getElementById('inv-mobile-drawer-home');
  const mobileClose = document.getElementById('inv-mobile-close-home');
  const mobileApply = document.getElementById('inv-mobile-apply-home');
  const mobileClear = document.getElementById('inv-mobile-clear-home');

  const syncToMobile = () => {
    root.querySelectorAll('[data-sync-home]').forEach(sel => {
      const target = document.getElementById(sel.dataset.syncHome);
      if (target) sel.value = target.value;
    });
  };
  const syncFromMobile = () => {
    root.querySelectorAll('[data-sync-home]').forEach(sel => {
      const target = document.getElementById(sel.dataset.syncHome);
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

  document.getElementById('clear-filters-btn-home')?.addEventListener('click', () => clearFilters(true));
  document.getElementById('clear-filters-btn2-home')?.addEventListener('click', () => clearFilters(true));

  applyFilters();
  return { applyFilters, clearFilters };
}

function statsHTML() {
  const stats = [
    { n: '350+', label: 'Unidades entregadas' },
    { n: '15', label: 'Años de trayectoria' },
    { n: '150 pts', label: 'Inspección certificada' },
    { n: '24 h', label: 'Respuesta financiera' },
  ];
  return `
<section style="background:var(--bg-void);">
  <div class="page-section" style="padding-top:64px;padding-bottom:64px;">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1px;background:var(--border-subtle);border:1px solid var(--border-subtle);" role="list">
      ${stats.map(s => `
        <div class="reveal" role="listitem" style="background:var(--bg-void);padding:36px 28px;">
          <p class="tabular" style="font-family:Manrope,Inter,sans-serif;font-size:38px;font-weight:500;letter-spacing:-0.03em;">${s.n}</p>
          <p style="color:var(--text-secondary);font-size:13px;letter-spacing:.04em;margin-top:8px;">${s.label}</p>
        </div>`).join('')}
    </div>
  </div>
</section>`;
}

/* ============================================================================
   FINANCIAMIENTO SECTION
   ============================================================================ */
function financiamientoSectionHTML() {
  return `
<section id="financiamiento" style="background:var(--bg-gallery);border-top:1px solid var(--border-subtle);scroll-margin-top:72px;" aria-label="Financiamiento">
  <div class="page-section">
    <div class="section-header reveal">
      <div>
        <span class="eyebrow">Servicios Financieros</span>
        <h2 class="section-title">Financiamiento a Medida</h2>
        <p class="section-lead" style="margin-top:10px;">
          Estructuras financieras claras y confidenciales, diseñadas junto a las principales entidades bancarias del país.
        </p>
      </div>
      <div class="collection-meta-block">
        <div class="collection-stat">
          <small>Evaluación</small>
          <strong class="tabular">24 h</strong>
        </div>
        <div class="collection-stat">
          <small>Plazos</small>
          <strong class="tabular">24–72 m</strong>
        </div>
      </div>
    </div>

    <div class="process-steps reveal" role="list" aria-label="Proceso de financiamiento">
      <div class="process-step" role="listitem">
        <span class="process-num">01 / SELECCIÓN</span>
        <div style="margin-bottom:14px;color:var(--text-primary);">${icons.compass(20)}</div>
        <h3 style="font-family:var(--font-display);font-size:18px;font-weight:500;margin-bottom:8px;">Elige tu unidad y cuota</h3>
        <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">Simula tu inicial y plazo preferido para proyectar una cuota mensual acorde a tu planificación.</p>
      </div>
      <div class="process-step" role="listitem">
        <span class="process-num">02 / EVALUACIÓN</span>
        <div style="margin-bottom:14px;color:var(--text-primary);">${icons.lock(20)}</div>
        <h3 style="font-family:var(--font-display);font-size:18px;font-weight:500;margin-bottom:8px;">Gestión confidencial</h3>
        <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">Nuestro departamento financiero tramita tu perfil ante entidades aliadas en menos de 24 horas hábiles.</p>
      </div>
      <div class="process-step" role="listitem">
        <span class="process-num">03 / ENTREGA</span>
        <div style="margin-bottom:14px;color:var(--text-primary);">${icons.trendingUp(20)}</div>
        <h3 style="font-family:var(--font-display);font-size:18px;font-weight:500;margin-bottom:8px;">Aprobación y firma</h3>
        <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">Recibe la propuesta definitiva de la entidad financiera y coordina la entrega de tu vehículo.</p>
      </div>
    </div>

    <div class="two-col-grid" style="align-items:start;">
      <div style="display:grid;gap:24px;">
        <div class="calc-box reveal">
          <span class="eyebrow">Simulador</span>
          <h3 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Calculadora Estimativa</h3>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:22px;">Los valores son referenciales y no constituyen aprobación automática. Las condiciones finales dependen de la entidad financiera.</p>

          <div style="display:grid;gap:14px;">
            <div class="field-group">
              <label class="field-label" for="fc-price">Valor del vehículo (USD)</label>
              <input type="number" id="fc-price" class="field-control tabular" value="60000" min="5000" step="1000">
            </div>
            <div class="field-group">
              <label class="field-label" for="fc-down">Inicial disponible (USD)</label>
              <input type="number" id="fc-down" class="field-control tabular" value="12000" min="0" step="1000">
              <p id="fc-down-pct" style="font-size:11.5px;color:var(--text-secondary);">20% del valor</p>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="field-group">
                <label class="field-label" for="fc-months">Plazo</label>
                <select id="fc-months" class="field-control">
                  <option value="24">24 meses</option>
                  <option value="36">36 meses</option>
                  <option value="48" selected>48 meses</option>
                  <option value="60">60 meses</option>
                  <option value="72">72 meses</option>
                </select>
              </div>
              <div class="field-group">
                <label class="field-label" for="fc-rate">Tasa anual (%)</label>
                <input type="number" id="fc-rate" class="field-control tabular" value="12" min="1" max="40" step="0.5">
              </div>
            </div>
          </div>

          <div class="calc-result" aria-live="polite">
            <div>
              <small style="font-size:11px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.1em;">Cuota mensual estimada</small>
              <p class="tabular" id="fc-monthly" style="font-family:Manrope,Inter,sans-serif;font-size:30px;font-weight:600;margin-top:4px;">USD $—</p>
            </div>
            <div style="text-align:right;font-size:13px;color:var(--text-secondary);">
              <p>Capital a financiar</p>
              <p class="tabular" id="fc-financed" style="font-weight:600;color:#fff;margin-top:2px;">—</p>
            </div>
          </div>
        </div>

        <div class="panel-box reveal">
          <span class="eyebrow">Red Bancaria (Demo)</span>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;">
            ${['Banco Popular', 'Banreservas', 'BHD', 'Scotiabank', 'Promerica'].map(b =>
              `<span style="border:1px solid var(--border-subtle);padding:7px 14px;font-size:12px;color:var(--text-secondary);border-radius:var(--radius-xs);">${b}</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="panel-box reveal">
        <span class="eyebrow">Solicitud Formal</span>
        <h3 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Enviar Pre-solicitud</h3>
        <p style="font-size:13px;color:var(--text-secondary);margin-bottom:24px;">Completa tus datos y un especialista financiero evaluará las mejores opciones para ti.</p>

        <form id="fin-form" novalidate style="display:grid;gap:14px;">
          <div class="field-group">
            <label class="field-label" for="fin-name">Nombre completo *</label>
            <input type="text" id="fin-name" name="name" class="field-control" required placeholder="Su nombre completo" autocomplete="name">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field-group">
              <label class="field-label" for="fin-phone">Teléfono *</label>
              <input type="tel" id="fin-phone" name="phone" class="field-control" required placeholder="+1 (809) 555-0000" autocomplete="tel">
            </div>
            <div class="field-group">
              <label class="field-label" for="fin-email">Correo electrónico</label>
              <input type="email" id="fin-email" name="email" class="field-control" placeholder="correo@ejemplo.com" autocomplete="email">
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="fin-vehicle">Vehículo de interés</label>
            <input type="text" id="fin-vehicle" name="message" class="field-control" placeholder="Ej. Porsche Macan GTS 2022">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field-group">
              <label class="field-label" for="fin-income">Ingresos mensuales (USD)</label>
              <input type="number" id="fin-income" name="monthly_income" class="field-control tabular" placeholder="Opcional" min="0">
            </div>
            <div class="field-group">
              <label class="field-label" for="fin-down-pay">Inicial disponible (USD)</label>
              <input type="number" id="fin-down-pay" name="down_payment" class="field-control tabular" placeholder="Opcional" min="0">
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="fin-comments">Comentarios</label>
            <textarea id="fin-comments" class="field-control" rows="3" placeholder="Plazo deseado o notas adicionales..."></textarea>
          </div>
          <button type="submit" class="btn-primary" id="fin-submit" style="width:100%;">Enviar solicitud</button>
          <div id="fin-feedback" role="status" aria-live="polite"></div>
        </form>
      </div>
    </div>
  </div>
</section>`;
}

function wireCalculator() {
  function calc() {
    const price = Number(document.getElementById('fc-price')?.value || 0);
    const down = Number(document.getElementById('fc-down')?.value || 0);
    const months = Number(document.getElementById('fc-months')?.value || 48);
    const rate = Number(document.getElementById('fc-rate')?.value || 12) / 100 / 12;
    const principal = Math.max(0, price - down);
    const pct = price > 0 ? Math.round((down / price) * 100) : 0;
    const monthly = rate > 0
      ? principal * (rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1)
      : principal / months;
    const monthlyEl = document.getElementById('fc-monthly');
    const financedEl = document.getElementById('fc-financed');
    const pctEl = document.getElementById('fc-down-pct');
    if (monthlyEl) monthlyEl.textContent = `USD $${Math.ceil(monthly).toLocaleString('en-US')}`;
    if (financedEl) financedEl.textContent = `USD $${principal.toLocaleString('en-US')}`;
    if (pctEl) pctEl.textContent = `${pct}% del valor`;
  }
  ['fc-price', 'fc-down', 'fc-months', 'fc-rate'].forEach(id => document.getElementById(id)?.addEventListener('input', calc));
  calc();
}

function wireFinForm() {
  document.getElementById('fin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const submit = document.getElementById('fin-submit');
    const feedback = document.getElementById('fin-feedback');
    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    if (!name || !phone) {
      feedback.innerHTML = `<p style="color:#fca5a5;font-size:13px;">Por favor ingrese nombre completo y teléfono.</p>`;
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Enviando…';
    try {
      const comments = document.getElementById('fin-comments')?.value?.trim();
      const veh = form.querySelector('[name="message"]')?.value?.trim();
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name, phone,
          email: form.querySelector('[name="email"]')?.value?.trim() || '',
          lead_type: 'financing',
          message: [veh, comments].filter(Boolean).join(' — '),
          monthly_income: form.querySelector('[name="monthly_income"]')?.value ? Number(form.querySelector('[name="monthly_income"]').value) : null,
          down_payment: form.querySelector('[name="down_payment"]')?.value ? Number(form.querySelector('[name="down_payment"]').value) : null
        })
      });
      feedback.innerHTML = `<p style="color:#6ee7b7;font-size:13px;">Solicitud recibida. Un especialista revisará tu perfil en menos de 24 horas.</p>`;
      form.reset();
      submit.textContent = 'Solicitud enviada';
    } catch (err) {
      feedback.innerHTML = `<p style="color:#fca5a5;font-size:13px;">${err.message}</p>`;
      submit.disabled = false;
      submit.textContent = 'Enviar solicitud';
    }
  });
}

/* ============================================================================
   NOSOTROS SECTION
   ============================================================================ */
function nosotrosSectionHTML() {
  const pillars = [
    { icon: icons.search(20), t: 'Transparencia Documentada', d: 'Historial verificado, kilometraje certificado y trazabilidad completa en cada unidad.' },
    { icon: icons.award(20), t: 'Estándar de Fabricante', d: 'Inspección técnica de 150 puntos antes de incorporar cualquier vehículo al showroom.' },
    { icon: icons.shield(20), t: 'Respaldo Mecánico', d: 'Cobertura de 90 días sobre tren motriz y sistemas principales para total tranquilidad.' },
    { icon: icons.layers(20), t: 'Curaduría Selectiva', d: 'No acumulamos volumen: elegimos configuraciones y versiones con alto valor de reventa.' },
    { icon: icons.zap(20), t: 'Movilidad Eficiente', d: 'Portafolio creciente de motorizaciones híbridas y mild-hybrid de última generación.' },
    { icon: icons.compass(20), t: 'Atención Personalizada', d: 'Citas privadas en showroom o entrega coordinada a domicilio con total discreción.' }
  ];

  return `
<section id="nosotros" style="background:var(--bg-void);border-top:1px solid var(--border-subtle);scroll-margin-top:72px;" aria-label="Sobre nosotros">
  <div class="page-section">
    <div class="section-header reveal">
      <div>
        <span class="eyebrow">Nuestra Filosofía</span>
        <h2 class="section-title">Excelencia Automotriz sin Concesiones</h2>
        <p class="section-lead" style="margin-top:10px;">
          Más de quince años redefiniendo la adquisición de vehículos de alta gama con rigor técnico y trato directo.
        </p>
      </div>
      <div class="collection-meta-block">
        <div class="collection-stat">
          <small>Trayectoria</small>
          <strong class="tabular">15+ años</strong>
        </div>
        <div class="collection-stat">
          <small>Entregas</small>
          <strong class="tabular">350+</strong>
        </div>
      </div>
    </div>

    <div class="two-col-grid reveal" style="align-items:center;gap:48px;margin-bottom:84px;">
      <div>
        <span class="eyebrow">El Origen</span>
        <h3 class="section-title" style="margin-bottom:20px;">Cada vehículo cuenta una historia de ingeniería.</h3>
        <p style="color:var(--text-secondary);font-size:15.5px;line-height:1.8;margin-bottom:18px;">
          Apex Motors nació con el propósito de transformar la compra de un automóvil premium en una experiencia transparente, serena y libre de fricciones.
        </p>
        <p style="color:var(--text-secondary);font-size:15.5px;line-height:1.8;">
          Nuestro equipo audita cada unidad en taller especializado antes de presentarla en galería, garantizando que el estado estético y mecánico esté a la altura de las expectativas más exigentes.
        </p>
      </div>
      <div style="aspect-ratio:16/10;overflow:hidden;background:var(--bg-gallery);border:1px solid var(--border-subtle);">
        <img src="/assets/vehicles/hero-prado.jpg" alt="Galería Apex Motors" style="width:100%;height:100%;object-fit:cover;" loading="lazy">
      </div>
    </div>

    <div style="margin-bottom:84px;">
      <div class="section-header reveal" style="margin-bottom:32px;">
        <div>
          <span class="eyebrow">Principios</span>
          <h3 class="section-title">Nuestros Pilares</h3>
        </div>
      </div>
      <div class="pillar-grid reveal" role="list">
        ${pillars.map(p => `
          <div class="pillar-cell" role="listitem">
            <div style="margin-bottom:16px;color:var(--accent-warm);">${p.icon}</div>
            <h4 style="font-family:var(--font-display);font-size:17px;font-weight:500;margin-bottom:8px;">${p.t}</h4>
            <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">${p.d}</p>
          </div>`).join('')}
      </div>
    </div>

    <div>
      <div class="section-header reveal" style="margin-bottom:32px;">
        <div>
          <span class="eyebrow">Dirección (Demo)</span>
          <h3 class="section-title">Equipo Especialista</h3>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1px;background:var(--border-subtle);border:1px solid var(--border-subtle);" role="list">
        ${[
          { name: 'Alejandro Morales', role: 'Director General', code: '01' },
          { name: 'Sofía Ramírez', role: 'Gerente Comercial', code: '02' },
          { name: 'Carlos Peña', role: 'Asesor Senior', code: '03' },
          { name: 'Valentina Cruz', role: 'Dirección Financiera', code: '04' }
        ].map(m => `
          <div class="reveal" role="listitem" style="background:var(--bg-void);padding:28px 24px;">
            <span style="font-size:11px;letter-spacing:.16em;color:var(--accent-warm);">${m.code}</span>
            <p style="font-family:var(--font-display);font-weight:500;font-size:17px;margin-top:10px;">${m.name}</p>
            <p style="color:var(--text-secondary);font-size:13px;margin-top:4px;">${m.role}</p>
          </div>`).join('')}
      </div>
    </div>
  </div>
</section>`;
}

/* ============================================================================
   CONTACTO SECTION
   ============================================================================ */
function contactoSectionHTML(s) {
  const waHref = `https://wa.me/${s.whatsapp_number}?text=${encodeURIComponent('Hola, me gustaría recibir información sobre sus vehículos disponibles.')}`;

  return `
<section id="contacto" style="background:var(--bg-gallery);border-top:1px solid var(--border-subtle);scroll-margin-top:72px;" aria-label="Contacto">
  <div class="page-section">
    <div class="section-header reveal">
      <div>
        <span class="eyebrow">Atención Directa</span>
        <h2 class="section-title">Visítanos o Escríbenos</h2>
        <p class="section-lead" style="margin-top:10px;">
          Coordinamos visitas privadas en nuestro showroom y asesoría remota inmediata.
        </p>
      </div>
    </div>

    <div class="two-col-grid" style="align-items:start;">
      <div style="display:grid;gap:24px;">
        <div class="panel-box reveal">
          <span class="eyebrow">Showroom</span>
          <h3 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:22px;">Información de Contacto</h3>
          <dl style="display:grid;gap:18px;font-size:14px;">
            <div style="display:flex;gap:14px;align-items:flex-start;">
              <span style="color:var(--accent-warm);margin-top:2px;">${icons.mapPin(17)}</span>
              <div>
                <dt class="field-label">Dirección</dt>
                <dd style="margin-top:4px;">${s.address}</dd>
              </div>
            </div>
            <div style="display:flex;gap:14px;align-items:flex-start;">
              <span style="color:var(--accent-warm);margin-top:2px;">${icons.phone(17)}</span>
              <div>
                <dt class="field-label">Teléfono</dt>
                <dd style="margin-top:4px;"><a href="tel:${s.phone}" style="text-decoration:underline;">${s.phone}</a></dd>
              </div>
            </div>
            <div style="display:flex;gap:14px;align-items:flex-start;">
              <span style="color:var(--accent-warm);margin-top:2px;">${icons.mail(17)}</span>
              <div>
                <dt class="field-label">Correo electrónico</dt>
                <dd style="margin-top:4px;"><a href="mailto:${s.email}" style="text-decoration:underline;">${s.email}</a></dd>
              </div>
            </div>
            <div style="display:flex;gap:14px;align-items:flex-start;">
              <span style="color:var(--accent-warm);margin-top:2px;">${icons.clock(17)}</span>
              <div>
                <dt class="field-label">Horarios</dt>
                <dd style="margin-top:4px;color:var(--text-secondary);line-height:1.7;">
                  Lunes – Viernes: ${s.business_hours?.weekdays || '9:00 AM – 7:00 PM'}<br>
                  Sábado: ${s.business_hours?.saturday || '9:00 AM – 5:00 PM'}<br>
                  Domingo: ${s.business_hours?.sunday || 'Cita previa'}
                </dd>
              </div>
            </div>
          </dl>

          <div style="display:flex;gap:12px;margin-top:28px;flex-wrap:wrap;">
            <a href="${waHref}" target="_blank" rel="noopener" class="btn-primary">${icons.whatsapp(16)} Escribir por WhatsApp</a>
            <a href="tel:${s.phone}" class="btn-secondary">${icons.phone(15)} Llamar ahora</a>
          </div>
        </div>

        <div class="panel-box reveal" style="padding:0;overflow:hidden;">
          <div style="padding:16px 24px;border-bottom:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;">
            <h4 style="font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;">Ubicación</h4>
            <span style="font-size:12px;color:var(--text-secondary);">Santo Domingo (Demo)</span>
          </div>
          <iframe
            title="Mapa de ubicación de Apex Motors"
            src="https://www.openstreetmap.org/export/embed.html?bbox=-69.946%2C18.462%2C-69.926%2C18.482&layer=mapnik"
            style="width:100%;height:280px;border:0;filter:invert(92%) hue-rotate(180deg) contrast(0.92);"
            loading="lazy"></iframe>
        </div>
      </div>

      <div class="panel-box reveal">
        <span class="eyebrow">Mensaje Directo</span>
        <h3 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Envíanos una Consulta</h3>
        <p style="font-size:13px;color:var(--text-secondary);margin-bottom:24px;">¿Buscas un modelo específico o deseas agendar una cita privada?</p>
        <form id="contact-form" novalidate style="display:grid;gap:14px;">
          <div class="field-group">
            <label class="field-label" for="c-name">Nombre completo *</label>
            <input type="text" id="c-name" name="name" class="field-control" required placeholder="Su nombre completo" autocomplete="name">
          </div>
          <div class="field-group">
            <label class="field-label" for="c-phone">Teléfono *</label>
            <input type="tel" id="c-phone" name="phone" class="field-control" required placeholder="+1 (809) 555-0000" autocomplete="tel">
          </div>
          <div class="field-group">
            <label class="field-label" for="c-email">Correo electrónico</label>
            <input type="email" id="c-email" name="email" class="field-control" placeholder="correo@ejemplo.com" autocomplete="email">
          </div>
          <div class="field-group">
            <label class="field-label" for="c-msg">Mensaje *</label>
            <textarea id="c-msg" name="message" class="field-control" rows="4" required placeholder="Cuéntanos cómo podemos ayudarte..."></textarea>
          </div>
          <button type="submit" class="btn-primary" id="c-submit" style="width:100%;">Enviar mensaje</button>
          <div id="c-feedback" role="status" aria-live="polite"></div>
        </form>
      </div>
    </div>
  </div>
</section>`;
}

function wireContactForm() {
  document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const submit = document.getElementById('c-submit');
    const feedback = document.getElementById('c-feedback');
    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    const message = form.querySelector('[name="message"]').value.trim();

    if (!name || !phone || !message) {
      feedback.innerHTML = `<p style="color:#fca5a5;font-size:13px;">Complete nombre, teléfono y mensaje.</p>`;
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Enviando…';
    try {
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          email: form.querySelector('[name="email"]').value.trim(),
          lead_type: 'contact',
          message
        })
      });
      feedback.innerHTML = `<p style="color:#6ee7b7;font-size:13px;">Mensaje enviado correctamente. Te contactaremos pronto.</p>`;
      form.reset();
      submit.textContent = 'Mensaje enviado';
    } catch (err) {
      feedback.innerHTML = `<p style="color:#fca5a5;font-size:13px;">${err.message}</p>`;
      submit.disabled = false;
      submit.textContent = 'Enviar mensaje';
    }
  });
}

export function footerHTML() {
  const s = getSettings();
  const navItems = [
    { href: '#inicio', scroll: 'inicio', label: 'Inicio' },
    { href: '#inventario', scroll: 'inventario', label: 'Inventario' },
    { href: '#financiamiento', scroll: 'financiamiento', label: 'Financiamiento' },
    { href: '#nosotros', scroll: 'nosotros', label: 'Nosotros' },
    { href: '#contacto', scroll: 'contacto', label: 'Contacto' }
  ];
  return `
<footer class="site-footer" role="contentinfo">
  <div class="footer-grid">
    <div>
      <p style="font-family:Manrope,Inter,sans-serif;font-size:18px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;margin-bottom:14px;">Apex Motors</p>
      <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.7;max-width:280px;">Concesionario especializado en vehículos de alta gama, inspeccionados y respaldados con atención personalizada.</p>
    </div>
    <div>
      <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.14em;color:var(--text-secondary);margin-bottom:14px;">Navegación</p>
      <nav aria-label="Pie de página">
        ${navItems.map(item =>
          `<a href="${item.href}" data-scroll="${item.scroll}" style="display:block;color:var(--text-secondary);font-size:13.5px;padding:5px 0;transition:color .2s;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color=''">
            ${item.label}
          </a>`).join('')}
      </nav>
    </div>
    <div>
      <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.14em;color:var(--text-secondary);margin-bottom:14px;">Contacto</p>
      <address style="font-style:normal;font-size:13.5px;color:var(--text-secondary);line-height:1.75;">
        <p>${s.address}</p>
        <p style="margin-top:6px;"><a href="tel:${s.phone}">${s.phone}</a></p>
        <p><a href="mailto:${s.email}">${s.email}</a></p>
      </address>
    </div>
    <div>
      <p style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.14em;color:var(--text-secondary);margin-bottom:14px;">Horario</p>
      <dl style="font-size:13.5px;color:var(--text-secondary);line-height:1.75;">
        <dt style="color:var(--text-primary);">Lunes – Viernes</dt>
        <dd>${s.business_hours?.weekdays || '9:00 AM – 7:00 PM'}</dd>
        <dt style="color:var(--text-primary);margin-top:6px;">Sábado</dt>
        <dd>${s.business_hours?.saturday || '9:00 AM – 5:00 PM'}</dd>
      </dl>
    </div>
  </div>
  <div class="footer-bottom">
    <p>&copy; ${new Date().getFullYear()} Apex Motors. Todos los derechos reservados.</p>
    <p>Datos de demostración — Plataforma de exhibición comercial.</p>
  </div>
</footer>`;
}
