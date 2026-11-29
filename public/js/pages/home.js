/**
 * HOME PAGE — Single-Page Scroll Experience
 * Preserves Cinematic Hero Carousel + Editorial Below-Hero + Transparent Inventory +
 * Financiamiento + Nosotros + Contacto + Footer.
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings, showToast } from '../app.js';
import { initHeroCarousel } from '../heroCarousel.js';
import { icons } from '../icons.js';
import { brandLogos } from '../brandLogos.js';
import { getFavorites, isFavorite, toggleFavorite, getCompareList, isCompared, toggleCompare, setCompareList } from '../userPrefs.js';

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
  const settings = getSettings();

  root.innerHTML =
    heroHTML(heroSlides) +
    quickSearchHTML() +
    brandsHTML(allVehicles) +
    inventarioSectionHTML(allVehicles) +
    comparadorSectionHTML() +
    statsHTML() +
    financiamientoSectionHTML(allVehicles) +
    agendarCitaSectionHTML() +
    procesoCompraSectionHTML() +
    tradeInSectionHTML() +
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
  const compCtrl = wireComparadorSection(root, allVehicles);
  const calcCtrl = wireCalculator(root, allVehicles);
  wireFinForm(root);
  wireAgendarCita(root, allVehicles);
  wireProcesoCompra(root);
  wireTradeInForm(root);
  wireFaq(root);
  wireContactForm(root);
  wireScrollReveal(root);
  wireCardPrefs(root, allVehicles, compCtrl, calcCtrl);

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
  const brandBtns = [...root.querySelectorAll('.brand-tile')];
  const resetBtn = root.querySelector('#brands-reset-btn');
  const brandSelect = document.getElementById('f-brand-home');

  function syncActiveBrand(activeBrand) {
    brandBtns.forEach(b => {
      const on = activeBrand && b.dataset.brand === activeBrand;
      b.classList.toggle('is-active', Boolean(on));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (resetBtn) {
      const isAll = !activeBrand || activeBrand === 'all';
      resetBtn.classList.toggle('is-active', isAll);
      resetBtn.setAttribute('aria-pressed', isAll ? 'true' : 'false');
    }
  }

  brandBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const chosen = btn.dataset.brand;
      const alreadyActive = brandSelect && brandSelect.value === chosen;
      invCtrl.clearFilters(false);
      if (brandSelect) brandSelect.value = alreadyActive ? 'all' : chosen;
      invCtrl.applyFilters();
      syncActiveBrand(alreadyActive ? 'all' : chosen);
      document.getElementById('inventario')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  resetBtn?.addEventListener('click', () => {
    invCtrl.clearFilters(false);
    if (brandSelect) brandSelect.value = 'all';
    invCtrl.applyFilters();
    syncActiveBrand('all');
    document.getElementById('inventario')?.scrollIntoView({ behavior: 'smooth' });
  });

  brandSelect?.addEventListener('change', () => {
    syncActiveBrand(brandSelect.value);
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

function brandsHTML(allVehicles = []) {
  const codeMap = {
    'Mercedes-Benz': 'MB',
    'BMW': 'BMW',
    'Porsche': 'POR',
    'Land Rover': 'JLR',
    'Audi': 'AUD',
    'Toyota': 'TYT',
    'Lexus': 'LEX',
    'Ford': 'FRD',
    'Honda': 'HND',
    'Hyundai': 'HYU'
  };

  const counts = new Map();
  for (const v of allVehicles) {
    if (!v.brand) continue;
    counts.set(v.brand, (counts.get(v.brand) || 0) + 1);
  }

  const brands = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({
      name,
      count,
      code: codeMap[name] || name.slice(0, 3).toUpperCase()
    }));

  if (!brands.length) return '';

  return `
<section class="brands-band" aria-label="Explorar por marca">
  <div class="brands-container">
    <div class="brands-head reveal">
      <div>
        <span class="brands-eyebrow">Fabricantes en Showroom</span>
        <h2 class="brands-title">Explorar por marca</h2>
      </div>
      <button type="button" id="brands-reset-btn" class="brands-all-btn is-active" aria-pressed="true">
        <span>Todas las marcas</span>
        <span class="brands-all-count tabular">${allVehicles.length}</span>
      </button>
    </div>

    <div class="brands-grid reveal" role="list">
      ${brands.map((b, idx) => `
        <button type="button" class="brand-tile" data-brand="${b.name}" role="listitem" aria-pressed="false" style="--stagger:${idx};">
          <div class="brand-tile-top">
            <span class="brand-logo">${brandLogos[b.name] || `<span class="brand-monogram tabular">${b.code}</span>`}</span>
            <span class="brand-arrow" aria-hidden="true">${icons.arrowRight(13)}</span>
          </div>
          <div class="brand-tile-bottom">
            <span class="brand-name">${b.name}</span>
            <span class="brand-count tabular">${b.count} ${b.count === 1 ? 'unidad' : 'unidades'}</span>
          </div>
        </button>`).join('')}
    </div>
  </div>
</section>`;
}

/* ============================================================================
   INVENTARIO SECTION (CLEAN PREMIUM AUTOMOTIVE SHOWROOM)
   ============================================================================ */
function inventarioSectionHTML(allVehicles) {
  const availableCount = allVehicles.filter(v => v.status === 'available').length;
  const brands = [...new Set(allVehicles.map(v => v.brand))].sort();
  const models = [...new Set(allVehicles.map(v => v.model))].sort();
  const bodies = [...new Set(allVehicles.map(v => v.body_type).filter(Boolean))].sort();
  const years = [...new Set(allVehicles.map(v => v.year))].sort((a, b) => b - a);

  return `
<section id="inventario" class="inv-section inv-page" aria-label="Inventario de vehículos">
  <div class="inv-ambient-backdrop" aria-hidden="true"></div>

  <header class="inv-header">
    <div class="inv-hero-header">
      <div class="inv-hero-copy">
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
      <div class="inv-filter-cell inv-filter-cell--search" id="cell-q-home">
        <span class="inv-filter-icon">${icons.search(15)}</span>
        <input type="search" id="f-q-home" class="inv-filter-input" placeholder="Buscar marca, modelo o año..." aria-label="Buscar por marca o modelo">
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-brand-home">
        <span class="inv-filter-icon">${icons.shield(14)}</span>
        <select id="f-brand-home" class="inv-filter-select" aria-label="Marca">
          <option value="">Marca</option>
          ${brands.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron" aria-hidden="true">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-model-home">
        <span class="inv-filter-icon">${localIcons.car(14)}</span>
        <select id="f-model-home" class="inv-filter-select" aria-label="Modelo">
          <option value="">Modelo</option>
          ${models.map(m => `<option value="${m}">${m}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron" aria-hidden="true">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop" id="cell-year-home">
        <span class="inv-filter-icon">${icons.calendar(14)}</span>
        <select id="f-year-min-home" class="inv-filter-select" aria-label="Año mínimo">
          <option value="">Año</option>
          ${years.map(y => `<option value="${y}">${y}+</option>`).join('')}
        </select>
        <span class="inv-filter-chevron" aria-hidden="true">${icons.chevronDown(13)}</span>
      </div>

      <div class="inv-filter-cell inv-filter-cell--desktop inv-filter-cell--hide-tablet" id="cell-price-home">
        <span class="inv-filter-icon">${localIcons.tag(14)}</span>
        <select id="f-price-max-home" class="inv-filter-select" aria-label="Precio máximo">
          <option value="">Precio</option>
          ${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta $${p.toLocaleString()}</option>`).join('')}
        </select>
        <span class="inv-filter-chevron" aria-hidden="true">${icons.chevronDown(13)}</span>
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
        <span class="inv-filter-chevron" aria-hidden="true">${icons.chevronDown(13)}</span>
      </div>

      <button type="button" id="toggle-adv-btn-home" class="inv-more-btn" aria-expanded="false" aria-controls="adv-drawer-home">
        ${icons.sliders(15)}
        <span>Filtros</span>
      </button>

      <button type="button" id="mobile-filter-btn-home" class="inv-mobile-filter-trigger" aria-label="Abrir filtros">
        ${icons.sliders(15)}
        <span>Filtros</span>
      </button>
    </div>

    <div class="inv-adv-panel" id="adv-drawer-home" aria-hidden="true">
      <div class="inv-adv-inner">
        <div class="inv-adv-field">
          <label class="inv-adv-label" for="f-body-home">Categoría</label>
          <select id="f-body-home" class="inv-adv-control">
            <option value="">Todas</option>
            ${bodies.map(b => `<option value="${b}">${b}</option>`).join('')}
          </select>
        </div>
        <div class="inv-adv-field">
          <label class="inv-adv-label" for="f-mileage-home">Kilometraje máx.</label>
          <select id="f-mileage-home" class="inv-adv-control">
            <option value="">Sin límite</option>
            <option value="15000">Hasta 15,000 km</option>
            <option value="25000">Hasta 25,000 km</option>
            <option value="35000">Hasta 35,000 km</option>
          </select>
        </div>
        <div class="inv-adv-field">
          <label class="inv-adv-label" for="f-status-home">Estado</label>
          <select id="f-status-home" class="inv-adv-control">
            <option value="">Todos</option>
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
          </select>
        </div>
        <div class="inv-adv-field">
          <label class="inv-adv-label" for="sort-select-home">Ordenar por</label>
          <select id="sort-select-home" class="inv-adv-control">
            <option value="newest">Más recientes</option>
            <option value="price_asc">Menor precio</option>
            <option value="price_desc">Mayor precio</option>
            <option value="mileage_asc">Menor kilometraje</option>
            <option value="year_desc">Año más reciente</option>
          </select>
        </div>
        <button type="button" id="clear-filters-btn-home" class="inv-clear-btn" style="display:none;">
          ${icons.close(14)} Limpiar
        </button>
      </div>
    </div>

    <div class="inv-filter-meta">
      <p id="results-count-home" class="inv-results-count" aria-live="polite"></p>
      <div class="inv-active-chips" id="active-chips-home"></div>
    </div>
  </div>

  <div class="inv-mobile-drawer-backdrop" id="inv-mobile-drawer-home" role="dialog" aria-modal="true" aria-label="Filtros de inventario" aria-hidden="true">
    <div class="inv-mobile-drawer">
      <div class="inv-mobile-drawer-head">
        <strong class="inv-mobile-drawer-title">Filtrar inventario</strong>
        <button type="button" id="inv-mobile-close-home" class="inv-mobile-close" aria-label="Cerrar filtros">
          ${icons.close(16)}
        </button>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Marca</label>
        <select data-sync-home="f-brand-home" class="inv-adv-control"><option value="">Todas</option>${brands.map(b => `<option value="${b}">${b}</option>`).join('')}</select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Modelo</label>
        <select data-sync-home="f-model-home" class="inv-adv-control"><option value="">Todos</option>${models.map(m => `<option value="${m}">${m}</option>`).join('')}</select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Año mínimo</label>
        <select data-sync-home="f-year-min-home" class="inv-adv-control"><option value="">Cualquiera</option>${years.map(y => `<option value="${y}">${y}+</option>`).join('')}</select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Precio máximo</label>
        <select data-sync-home="f-price-max-home" class="inv-adv-control"><option value="">Sin límite</option>${[45000, 55000, 65000, 75000, 90000].map(p => `<option value="${p}">Hasta $${p.toLocaleString()}</option>`).join('')}</select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Transmisión</label>
        <select data-sync-home="f-tx-home" class="inv-adv-control"><option value="">Todas</option><option value="Automática">Automática</option><option value="PDK">PDK</option><option value="Steptronic">Steptronic</option><option value="S Tronic">S Tronic</option><option value="CVT">CVT</option><option value="DCT">DCT</option></select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Categoría</label>
        <select data-sync-home="f-body-home" class="inv-adv-control"><option value="">Todas</option>${bodies.map(b => `<option value="${b}">${b}</option>`).join('')}</select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Kilometraje máx.</label>
        <select data-sync-home="f-mileage-home" class="inv-adv-control"><option value="">Sin límite</option><option value="15000">Hasta 15,000 km</option><option value="25000">Hasta 25,000 km</option><option value="35000">Hasta 35,000 km</option></select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Estado</label>
        <select data-sync-home="f-status-home" class="inv-adv-control"><option value="">Todos</option><option value="available">Disponible</option><option value="reserved">Reservado</option><option value="sold">Vendido</option></select>
      </div>
      <div class="inv-adv-field"><label class="inv-adv-label">Ordenar por</label>
        <select data-sync-home="sort-select-home" class="inv-adv-control"><option value="newest">Más recientes</option><option value="price_asc">Menor precio</option><option value="price_desc">Mayor precio</option><option value="mileage_asc">Menor kilometraje</option><option value="year_desc">Año más reciente</option></select>
      </div>
      <div class="inv-mobile-drawer-actions">
        <button type="button" id="inv-mobile-clear-home" class="inv-mobile-btn-clear">Limpiar</button>
        <button type="button" id="inv-mobile-apply-home" class="inv-mobile-btn-apply">Aplicar</button>
      </div>
    </div>
  </div>

  <div class="inv-catalog-wrap">
    <div class="inv-catalog-grid" id="vehicle-grid-home" role="list" aria-label="Catálogo de vehículos"></div>

    <div class="inv-empty-state" id="empty-state-home" style="display:none;" role="status">
      <div class="inv-empty-icon">
        ${icons.search(20)}
      </div>
      <p class="inv-empty-title">Sin coincidencias en el inventario</p>
      <p class="inv-empty-sub">Ajusta los criterios de búsqueda o restablece los filtros activos.</p>
      <button type="button" id="clear-filters-btn2-home" class="inv-empty-btn">Restablecer filtros</button>
    </div>

    <div class="inv-pagination" id="pagination-bar-home" aria-label="Paginación"></div>
  </div>
</section>`;
}

export function catalogCardHTML(v, unitNum = 1, staggerIdx = 0) {
  const img = v.images?.[0]?.image_url || '';
  const photoCount = v.images?.length || 0;
  const statusLabel = getStatusLabel(v.status);
  const isSold = v.status === 'sold';
  const isReserved = v.status === 'reserved';
  const s = getSettings();
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model}${v.version ? ' ' + v.version : ''}. ¿Podrían darme más información?`);
  const tint = v.hero_color || '#34465A';
  const km = formatMileage(v.mileage);
  const txShort = (v.transmission || '').split(' ')[0];
  const favActive = isFavorite(v.id);
  const cmpActive = isCompared(v.id);

  return `
<article class="vcard reveal" role="listitem" style="--stagger:${staggerIdx};">
  <div class="vcard-media-wrap">
    <a href="/inventario/${v.slug}" class="vcard-stage" data-nav-to="/inventario/${v.slug}" style="--vtint:${tint};">
      <div class="vcard-stage-tint" aria-hidden="true"></div>
      ${img
        ? `<img class="vcard-img" src="${img}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">`
        : `<div class="vcard-no-img">${localIcons.camera(20)}<span>Sin fotografía</span></div>`
      }
      <span class="vcard-status vcard-status--${v.status}">
        <span class="vcard-status-dot" aria-hidden="true"></span>${statusLabel}
      </span>
      ${photoCount > 1
        ? `<span class="vcard-photocount tabular" aria-label="${photoCount} fotografías">${localIcons.camera(11)} ${photoCount}</span>`
        : ''}
    </a>
  </div>

  <div class="vcard-body">
    <div class="vcard-header">
      <div class="vcard-brand-row">
        <span class="vcard-brand">${v.brand}</span>
        <span class="vcard-year tabular">${v.year}</span>
      </div>
      <h3 class="vcard-model">
        <a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}">${v.model}</a>
      </h3>
      <p class="vcard-version">${v.version || v.body_type || 'Showroom'}</p>
    </div>

    <div class="vcard-specs tabular" aria-label="Especificaciones principales">
      <span class="vcard-spec">${icons.calendar(12)}<span>${v.year}</span></span>
      <span class="vcard-spec">${icons.gauge(12)}<span>${km}</span></span>
      <span class="vcard-spec">${icons.cog(12)}<span>${txShort}</span></span>
      <span class="vcard-spec">${icons.fuel(12)}<span>${v.fuel_type}</span></span>
    </div>

    <div class="vcard-footer">
      <div class="vcard-price-block">
        <span class="vcard-currency">USD</span>
        <strong class="vcard-price tabular">$${Number(v.price).toLocaleString('en-US')}</strong>
      </div>
      <div class="vcard-actions">
        <a href="/inventario/${v.slug}" class="vcard-cta${isSold || isReserved ? ' vcard-cta--muted' : ''}" data-nav-to="/inventario/${v.slug}">
          <span>Ver detalles</span>
          ${icons.arrowRight(13)}
        </a>
        <button type="button" class="vcard-util-btn vcard-fav-btn${favActive ? ' is-active' : ''}" data-fav-id="${v.id}" aria-label="Guardar ${v.brand} ${v.model} en favoritos" aria-pressed="${favActive ? 'true' : 'false'}" title="Favorito">${icons.heart(13)}</button>
        <button type="button" class="vcard-util-btn vcard-cmp-btn${cmpActive ? ' is-active' : ''}" data-cmp-id="${v.id}" aria-label="Comparar ${v.brand} ${v.model}" aria-pressed="${cmpActive ? 'true' : 'false'}" title="Comparar">${icons.compare(13)}</button>
        ${!isSold
          ? `<a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="vcard-wa" aria-label="Consultar ${v.brand} ${v.model} por WhatsApp">${icons.whatsapp(14)}</a>`
          : ''}
      </div>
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
      <span class="inv-chip">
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

    grid.innerHTML = page.map((v, i) => catalogCardHTML(v, (currentPage - 1) * PAGE_SIZE + i + 1, i)).join('');

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion && grid.animate && total > 0) {
      grid.animate(
        [
          { opacity: 0.35, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }

    if (pagination) {
      pagination.innerHTML = '';
      if (totalPages > 1) {
        for (let p = 1; p <= totalPages; p++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = p;
          btn.className = p === currentPage ? 'inv-page-btn is-active' : 'inv-page-btn';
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
    advDrawer.setAttribute('aria-hidden', open ? 'false' : 'true');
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
    mobileDrawer?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  mobileBtn?.addEventListener('click', () => {
    syncToMobile();
    mobileDrawer?.classList.add('open');
    mobileDrawer?.setAttribute('aria-hidden', 'false');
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

function wireCardPrefs(root, allVehicles, compCtrl, calcCtrl) {
  root.addEventListener('click', (e) => {
    const favBtn = e.target.closest('.vcard-fav-btn');
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      const id = favBtn.dataset.favId;
      const added = toggleFavorite(id);
      const v = allVehicles.find(item => item.id === id);
      showToast(added ? `${v ? `${v.brand} ${v.model}` : 'Vehículo'} guardado en favoritos` : 'Eliminado de favoritos');
      return;
    }
    const cmpBtn = e.target.closest('.vcard-cmp-btn');
    if (cmpBtn) {
      e.preventDefault();
      e.stopPropagation();
      const id = cmpBtn.dataset.cmpId;
      const res = toggleCompare(id);
      if (res.full) {
        showToast('Puedes comparar hasta 3 vehículos a la vez');
        return;
      }
      const v = allVehicles.find(item => item.id === id);
      showToast(res.added ? `${v ? `${v.brand} ${v.model}` : 'Vehículo'} añadido al comparador` : 'Quitado del comparador');
      return;
    }
    const simBtn = e.target.closest('[data-sim-vehicle]');
    if (simBtn && calcCtrl) {
      e.preventDefault();
      calcCtrl.selectVehicle(simBtn.dataset.simVehicle);
      document.getElementById('financiamiento')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  const syncButtons = () => {
    const favs = new Set(getFavorites());
    const cmps = new Set(getCompareList());
    root.querySelectorAll('.vcard-fav-btn').forEach(btn => {
      const active = favs.has(btn.dataset.favId);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    root.querySelectorAll('.vcard-cmp-btn').forEach(btn => {
      const active = cmps.has(btn.dataset.cmpId);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    compCtrl?.render();
  };
  window.addEventListener('apex:prefs-changed', syncButtons);
}

/* ============================================================================
   COMPARADOR & FAVORITOS (#comparador) — Clean Steel Mist
   ============================================================================ */
function comparadorSectionHTML() {
  return `
<section id="comparador" class="cp-section cp-section--white cp-compare-band" aria-label="Comparador y favoritos">
  <div class="cp-container">
    <div class="cp-head reveal">
      <div>
        <span class="cp-eyebrow">Herramienta de Decisión</span>
        <h2 class="cp-title">Compara Unidades y Favoritos</h2>
      </div>
      <div class="cp-seg-tabs" role="tablist" aria-label="Modo de exploración">
        <button type="button" class="cp-seg-tab is-active" data-comp-tab="compare" role="tab" aria-selected="true">
          ${icons.compare(15)}
          <span>Comparador</span>
          <span class="cp-tab-badge tabular" id="cmp-count-badge">0</span>
        </button>
        <button type="button" class="cp-seg-tab" data-comp-tab="favorites" role="tab" aria-selected="false">
          ${icons.heart(15)}
          <span>Favoritos</span>
          <span class="cp-tab-badge tabular" id="fav-count-badge">0</span>
        </button>
      </div>
    </div>

    <div id="comp-panel-compare" class="cp-comp-panel" role="tabpanel">
      <div class="cp-comp-slots" id="comp-slots-bar"></div>
      <div class="cp-comp-table-wrap" id="comp-table-wrap"></div>
    </div>

    <div id="comp-panel-favorites" class="cp-comp-panel" role="tabpanel" hidden>
      <div id="fav-grid-wrap"></div>
    </div>
  </div>
</section>`;
}

function wireComparadorSection(root, allVehicles) {
  const comparePanel = document.getElementById('comp-panel-compare');
  const favPanel = document.getElementById('comp-panel-favorites');
  const slotsBar = document.getElementById('comp-slots-bar');
  const tableWrap = document.getElementById('comp-table-wrap');
  const favWrap = document.getElementById('fav-grid-wrap');
  const cmpBadge = document.getElementById('cmp-count-badge');
  const favBadge = document.getElementById('fav-count-badge');

  root.querySelectorAll('[data-comp-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.compTab;
      root.querySelectorAll('[data-comp-tab]').forEach(t => {
        const on = t.dataset.compTab === target;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (comparePanel) comparePanel.hidden = target !== 'compare';
      if (favPanel) favPanel.hidden = target !== 'favorites';
    });
  });

  // Seed default 2 vehicles if compare list is empty so first-time visitors see it working immediately
  if (getCompareList().length === 0 && allVehicles.length >= 2) {
    const avail = allVehicles.filter(v => v.status !== 'sold');
    const seed = (avail.length >= 2 ? avail : allVehicles).slice(0, 2).map(v => v.id);
    setCompareList(seed);
  }

  function render() {
    const cmpIds = getCompareList().filter(id => allVehicles.some(v => v.id === id));
    const favIds = getFavorites().filter(id => allVehicles.some(v => v.id === id));
    if (cmpBadge) cmpBadge.textContent = String(cmpIds.length);
    if (favBadge) favBadge.textContent = String(favIds.length);

    const selected = cmpIds.map(id => allVehicles.find(v => v.id === id)).filter(Boolean);

    if (slotsBar) {
      const slotIndices = [0, 1, 2];
      slotsBar.innerHTML = slotIndices.map(idx => {
        const currentId = cmpIds[idx] || '';
        return `
          <div class="cp-comp-slot">
            <label class="cp-label" for="cmp-slot-${idx}">Unidad 0${idx + 1}</label>
            <select id="cmp-slot-${idx}" class="cp-input cp-comp-select" data-slot-idx="${idx}">
              <option value="">— Seleccionar vehículo —</option>
              ${allVehicles.map(v => `
                <option value="${v.id}" ${v.id === currentId ? 'selected' : ''}>
                  ${v.year} ${v.brand} ${v.model} (${formatPrice(v.price)})
                </option>`).join('')}
            </select>
          </div>`;
      }).join('');

      slotsBar.querySelectorAll('.cp-comp-select').forEach(sel => {
        sel.addEventListener('change', () => {
          const nextIds = [0, 1, 2]
            .map(i => document.getElementById(`cmp-slot-${i}`)?.value || '')
            .filter(Boolean);
          const unique = [...new Set(nextIds)];
          setCompareList(unique);
        });
      });
    }

    if (tableWrap) {
      if (selected.length < 2) {
        tableWrap.innerHTML = `
          <div class="cp-empty-inline">
            <p>Selecciona al menos 2 unidades arriba o usa el botón comparar en cualquier tarjeta del inventario.</p>
          </div>`;
      } else {
        const rows = [
          { label: 'Precio', fn: v => `<strong class="cp-comp-price tabular">${formatPrice(v.price)}</strong>` },
          { label: 'Estado', fn: v => `<span class="vcard-status vcard-status--${v.status} cp-inline-status"><span class="vcard-status-dot"></span>${getStatusLabel(v.status)}</span>` },
          { label: 'Año', fn: v => `<span class="tabular">${v.year}</span>` },
          { label: 'Kilometraje', fn: v => `<span class="tabular">${formatMileage(v.mileage)}</span>` },
          { label: 'Motorización', fn: v => v.engine || '—' },
          { label: 'Transmisión', fn: v => v.transmission || '—' },
          { label: 'Combustible', fn: v => v.fuel_type || '—' },
          { label: 'Tracción', fn: v => v.drivetrain || '—' },
          { label: 'Color exterior', fn: v => v.exterior_color || '—' }
        ];
        tableWrap.innerHTML = `
          <div class="cp-comp-grid" style="--cols:${selected.length};">
            <div class="cp-comp-row cp-comp-row--head">
              <div class="cp-comp-label-cell">Unidad</div>
              ${selected.map(v => `
                <div class="cp-comp-veh-head">
                  <a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}" class="cp-comp-thumb">
                    <img src="${v.images?.[0]?.image_url || ''}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">
                  </a>
                  <span class="cp-comp-brand">${v.brand} · ${v.year}</span>
                  <strong class="cp-comp-model">${v.model}</strong>
                </div>`).join('')}
            </div>
            ${rows.map(r => `
              <div class="cp-comp-row">
                <div class="cp-comp-label-cell">${r.label}</div>
                ${selected.map(v => `<div class="cp-comp-val-cell">${r.fn(v)}</div>`).join('')}
              </div>`).join('')}
            <div class="cp-comp-row cp-comp-row--actions">
              <div class="cp-comp-label-cell">Acciones</div>
              ${selected.map(v => `
                <div class="cp-comp-val-cell cp-comp-act-cell">
                  <a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}" class="cp-btn-sm">Ver ficha</a>
                  <button type="button" class="cp-btn-sm-ghost" data-sim-vehicle="${v.id}">Simular cuota</button>
                </div>`).join('')}
            </div>
          </div>`;
        tableWrap.querySelectorAll('[data-nav-to]').forEach(el => {
          el.addEventListener('click', (e) => {
            e.preventDefault();
            window.history.pushState({}, '', el.dataset.navTo);
            window.dispatchEvent(new PopStateEvent('popstate'));
          });
        });
      }
    }

    if (favWrap) {
      const favVehs = favIds.map(id => allVehicles.find(v => v.id === id)).filter(Boolean);
      if (!favVehs.length) {
        favWrap.innerHTML = `
          <div class="cp-empty-inline">
            <p>Aún no has guardado vehículos en favoritos. Haz clic en el ícono de corazón en cualquier unidad del inventario.</p>
            <a href="#inventario" class="cp-btn-sm" data-scroll="inventario">Explorar inventario</a>
          </div>`;
      } else {
        favWrap.innerHTML = `
          <div class="cp-fav-grid">
            ${favVehs.map(v => `
              <article class="cp-fav-card">
                <a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}" class="cp-fav-img">
                  <img src="${v.images?.[0]?.image_url || ''}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">
                </a>
                <div class="cp-fav-body">
                  <span class="cp-comp-brand">${v.brand} · ${v.year}</span>
                  <strong class="cp-comp-model">${v.model}</strong>
                  <span class="cp-fav-price tabular">${formatPrice(v.price)}</span>
                  <div class="cp-fav-actions">
                    <a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}" class="cp-btn-sm">Ver ficha</a>
                    <button type="button" class="cp-btn-sm-ghost vcard-cmp-btn" data-cmp-id="${v.id}">${isCompared(v.id) ? 'En comparador' : 'Comparar'}</button>
                    <button type="button" class="cp-btn-sm-ghost vcard-fav-btn is-active" data-fav-id="${v.id}" aria-label="Quitar de favoritos">${icons.close(13)}</button>
                  </div>
                </div>
              </article>`).join('')}
          </div>`;
        favWrap.querySelectorAll('[data-nav-to]').forEach(el => {
          el.addEventListener('click', (e) => {
            e.preventDefault();
            window.history.pushState({}, '', el.dataset.navTo);
            window.dispatchEvent(new PopStateEvent('popstate'));
          });
        });
      }
    }
  }

  render();
  return { render };
}

function statsHTML() {
  const stats = [
    { n: '350+', label: 'Unidades entregadas', code: '01' },
    { n: '15', label: 'Años de trayectoria', code: '02' },
    { n: '150 pts', label: 'Inspección certificada', code: '03' },
    { n: '24 h', label: 'Respuesta financiera', code: '04' },
  ];
  return `
<section class="cp-section cp-section--smoke cp-stats-band" aria-label="Indicadores de trayectoria">
  <div class="cp-container">
    <div class="cp-stats-grid" role="list">
      ${stats.map((s, idx) => `
        <div class="cp-stat-item reveal" role="listitem" style="--stagger:${idx};">
          <span class="cp-stat-code tabular">${s.code}</span>
          <p class="cp-stat-num tabular">${s.n}</p>
          <p class="cp-stat-label">${s.label}</p>
        </div>`).join('')}
    </div>
  </div>
</section>`;
}

/* ============================================================================
   FINANCIAMIENTO SECTION — Deep Slate Navy Interactive Experience
   ============================================================================ */
function financiamientoSectionHTML(allVehicles = []) {
  const selectable = allVehicles.filter(v => v.status !== 'sold');
  return `
<section id="financiamiento" class="cp-section cp-section--navy" aria-label="Financiamiento interactivo">
  <div class="cp-container">
    <div class="cp-head reveal">
      <div>
        <span class="cp-eyebrow cp-eyebrow--light">Simulador Financiero</span>
        <h2 class="cp-title cp-title--light">Calcula tu Plan en Tiempo Real</h2>
      </div>
      <div class="cp-head-pills">
        <div class="cp-metric-pill cp-metric-pill--dark">
          <small>Evaluación</small>
          <strong class="tabular">24 h</strong>
        </div>
        <div class="cp-metric-pill cp-metric-pill--dark">
          <small>Plazos</small>
          <strong class="tabular">24–72 m</strong>
        </div>
      </div>
    </div>

    <div class="cp-two-col cp-fin-layout">
      <div class="cp-stack">
        <div class="cp-card cp-card--navy-glass reveal">
          <div class="cp-fin-controls">
            <div class="cp-field">
              <label class="cp-label cp-label--light" for="fc-vehicle-pick">Vehículo del inventario (opcional)</label>
              <select id="fc-vehicle-pick" class="cp-input cp-input--dark">
                <option value="">Monto personalizado</option>
                ${selectable.map(v => `
                  <option value="${v.id}" data-price="${v.price}" data-label="${v.year} ${v.brand} ${v.model}" data-img="${v.images?.[0]?.image_url || ''}">
                    ${v.year} ${v.brand} ${v.model} — ${formatPrice(v.price)}
                  </option>`).join('')}
              </select>
            </div>

            <div id="fc-vehicle-preview" class="cp-fin-preview" hidden>
              <img id="fc-preview-img" src="" alt="">
              <div>
                <strong id="fc-preview-name"></strong>
                <span id="fc-preview-price" class="tabular"></span>
              </div>
            </div>

            <div class="cp-field-row">
              <div class="cp-field">
                <label class="cp-label cp-label--light" for="fc-price">Precio del vehículo (USD)</label>
                <input type="number" id="fc-price" class="cp-input cp-input--dark tabular" value="60000" min="5000" step="1000">
              </div>
              <div class="cp-field">
                <label class="cp-label cp-label--light" for="fc-rate">Tasa anual referencial (%)</label>
                <input type="number" id="fc-rate" class="cp-input cp-input--dark tabular" value="12" min="1" max="35" step="0.5">
              </div>
            </div>

            <div class="cp-field">
              <div class="cp-slider-head">
                <label class="cp-label cp-label--light" for="fc-down-slider">Inicial (%)</label>
                <span class="cp-slider-readout tabular"><strong id="fc-down-pct">20%</strong> · <span id="fc-down-amt">USD $12,000</span></span>
              </div>
              <input type="range" id="fc-down-slider" class="cp-range" min="10" max="70" step="5" value="20">
              <div class="cp-range-scale tabular"><span>10%</span><span>30%</span><span>50%</span><span>70%</span></div>
            </div>

            <div class="cp-field">
              <span class="cp-label cp-label--light">Plazo de financiamiento</span>
              <div class="cp-pill-group" id="fc-term-pills" role="radiogroup" aria-label="Plazo en meses">
                ${[24, 36, 48, 60, 72].map(m => `
                  <button type="button" class="cp-term-pill${m === 48 ? ' is-active' : ''}" data-months="${m}" aria-checked="${m === 48 ? 'true' : 'false'}" role="radio">${m} m</button>`).join('')}
              </div>
              <input type="hidden" id="fc-months" value="48">
            </div>
          </div>

          <div class="cp-fin-breakdown" aria-live="polite">
            <div class="cp-fin-quota-row">
              <div>
                <small class="cp-calc-kicker cp-calc-kicker--light">Cuota mensual estimada</small>
                <p class="cp-calc-monthly cp-calc-monthly--light tabular" id="fc-monthly">USD $—</p>
              </div>
              <div class="cp-calc-right cp-calc-right--light">
                <small>Capital a financiar</small>
                <strong class="tabular" id="fc-financed">—</strong>
              </div>
            </div>

            <div class="cp-bar-track" aria-hidden="true">
              <div class="cp-bar-seg cp-bar-seg--down" id="fc-bar-down" style="width:20%;"></div>
              <div class="cp-bar-seg cp-bar-seg--principal" id="fc-bar-principal" style="width:80%;"></div>
            </div>
            <div class="cp-bar-legend tabular">
              <span><i class="cp-dot cp-dot--down"></i>Inicial: <strong id="fc-leg-down">$12,000</strong></span>
              <span><i class="cp-dot cp-dot--principal"></i>Financiado: <strong id="fc-leg-prin">$48,000</strong></span>
            </div>

            <p class="cp-fin-disclaimer">
              Estimación referencial con fines informativos. No representa aprobación ni oferta bancaria definitiva; las condiciones finales dependen de la evaluación crediticia.
            </p>

            <button type="button" class="cp-btn-accent" id="fc-apply-quote">
              <span>Solicitar cotización con estos valores</span>
              ${icons.arrowRight(15)}
            </button>
          </div>
        </div>

        <div class="cp-card cp-card--navy-compact reveal">
          <span class="cp-eyebrow cp-eyebrow--light">Entidades Referenciales (Demo)</span>
          <div class="cp-bank-pills">
            ${['Banco Popular', 'Banreservas', 'BHD', 'Scotiabank', 'Promerica'].map(b =>
              `<span class="cp-bank-pill cp-bank-pill--dark">${b}</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="cp-card cp-card--elevated reveal">
        <span class="cp-eyebrow">Pre-evaluación</span>
        <h3 class="cp-card-title">Solicitar Cotización</h3>
        <p class="cp-card-sub">Envía tu simulación y recibe respuesta confidencial en menos de 24 horas hábiles.</p>

        <form id="fin-form" novalidate class="cp-form-grid">
          <div class="cp-field">
            <label class="cp-label" for="fin-name">Nombre completo *</label>
            <input type="text" id="fin-name" name="name" class="cp-input" required placeholder="Su nombre completo" autocomplete="name">
          </div>
          <div class="cp-field-row">
            <div class="cp-field">
              <label class="cp-label" for="fin-phone">Teléfono / WhatsApp *</label>
              <input type="tel" id="fin-phone" name="phone" class="cp-input" required placeholder="+1 (809) 555-0000" autocomplete="tel">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="fin-email">Correo electrónico</label>
              <input type="email" id="fin-email" name="email" class="cp-input" placeholder="correo@ejemplo.com" autocomplete="email">
            </div>
          </div>
          <div class="cp-field">
            <label class="cp-label" for="fin-vehicle">Vehículo / Simulación</label>
            <input type="text" id="fin-vehicle" name="message" class="cp-input" placeholder="Ej. Porsche Macan GTS 2022">
          </div>
          <div class="cp-field-row">
            <div class="cp-field">
              <label class="cp-label" for="fin-income">Ingresos mensuales (USD)</label>
              <input type="number" id="fin-income" name="monthly_income" class="cp-input tabular" placeholder="Opcional" min="0">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="fin-down-pay">Inicial disponible (USD)</label>
              <input type="number" id="fin-down-pay" name="down_payment" class="cp-input tabular" placeholder="12000" min="0">
            </div>
          </div>
          <div class="cp-field">
            <label class="cp-label" for="fin-comments">Notas adicionales</label>
            <textarea id="fin-comments" class="cp-input cp-textarea" rows="2" placeholder="Plazo deseado o comentarios..."></textarea>
          </div>
          <button type="submit" class="cp-btn-primary" id="fin-submit">Enviar solicitud</button>
          <div id="fin-feedback" class="cp-feedback" role="status" aria-live="polite"></div>
        </form>
      </div>
    </div>
  </div>
</section>`;
}

function wireCalculator(root, allVehicles = []) {
  const pickEl = document.getElementById('fc-vehicle-pick');
  const priceEl = document.getElementById('fc-price');
  const sliderEl = document.getElementById('fc-down-slider');
  const rateEl = document.getElementById('fc-rate');
  const monthsEl = document.getElementById('fc-months');
  const previewBox = document.getElementById('fc-vehicle-preview');
  const previewImg = document.getElementById('fc-preview-img');
  const previewName = document.getElementById('fc-preview-name');
  const previewPrice = document.getElementById('fc-preview-price');

  function getValues() {
    const price = Math.max(0, Number(priceEl?.value || 0));
    const pct = Number(sliderEl?.value || 20);
    const down = Math.round(price * (pct / 100));
    const months = Number(monthsEl?.value || 48);
    const annualRate = Math.max(0, Number(rateEl?.value || 12));
    const r = annualRate / 100 / 12;
    const principal = Math.max(0, price - down);
    const monthly = r > 0
      ? principal * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
      : (months > 0 ? principal / months : 0);
    return { price, pct, down, months, annualRate, principal, monthly };
  }

  function calc() {
    const { price, pct, down, principal, monthly } = getValues();
    const monthlyEl = document.getElementById('fc-monthly');
    const financedEl = document.getElementById('fc-financed');
    const pctEl = document.getElementById('fc-down-pct');
    const amtEl = document.getElementById('fc-down-amt');
    const legDown = document.getElementById('fc-leg-down');
    const legPrin = document.getElementById('fc-leg-prin');
    const barDown = document.getElementById('fc-bar-down');
    const barPrin = document.getElementById('fc-bar-principal');

    if (monthlyEl) monthlyEl.textContent = `USD $${Math.ceil(monthly).toLocaleString('en-US')}`;
    if (financedEl) financedEl.textContent = `USD $${principal.toLocaleString('en-US')}`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (amtEl) amtEl.textContent = `USD $${down.toLocaleString('en-US')}`;
    if (legDown) legDown.textContent = `$${down.toLocaleString('en-US')}`;
    if (legPrin) legPrin.textContent = `$${principal.toLocaleString('en-US')}`;
    if (barDown && barPrin && price > 0) {
      barDown.style.width = `${pct}%`;
      barPrin.style.width = `${100 - pct}%`;
    }
  }

  function selectVehicle(vehicleId) {
    if (!pickEl) return;
    pickEl.value = vehicleId || '';
    const v = allVehicles.find(item => item.id === vehicleId);
    if (v && priceEl) {
      priceEl.value = v.price;
      if (previewBox && previewImg && previewName && previewPrice) {
        previewImg.src = v.images?.[0]?.image_url || '';
        previewName.textContent = `${v.year} ${v.brand} ${v.model}`;
        previewPrice.textContent = formatPrice(v.price);
        previewBox.hidden = false;
      }
    } else if (previewBox) {
      previewBox.hidden = true;
    }
    calc();
  }

  pickEl?.addEventListener('change', () => selectVehicle(pickEl.value));
  priceEl?.addEventListener('input', () => {
    if (pickEl && pickEl.value) {
      const opt = pickEl.selectedOptions[0];
      if (opt && Number(opt.dataset.price) !== Number(priceEl.value)) {
        pickEl.value = '';
        if (previewBox) previewBox.hidden = true;
      }
    }
    calc();
  });
  sliderEl?.addEventListener('input', calc);
  rateEl?.addEventListener('input', calc);

  root.querySelectorAll('#fc-term-pills .cp-term-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      if (monthsEl) monthsEl.value = btn.dataset.months;
      root.querySelectorAll('#fc-term-pills .cp-term-pill').forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      calc();
    });
  });

  document.getElementById('fc-apply-quote')?.addEventListener('click', () => {
    const { price, pct, down, months, annualRate, monthly } = getValues();
    const selOpt = pickEl?.selectedOptions?.[0];
    const vehLabel = selOpt && selOpt.value ? selOpt.dataset.label : `Vehículo de USD $${price.toLocaleString('en-US')}`;
    const vehInput = document.getElementById('fin-vehicle');
    const downInput = document.getElementById('fin-down-pay');
    const commentsInput = document.getElementById('fin-comments');
    if (vehInput) vehInput.value = vehLabel;
    if (downInput) downInput.value = down;
    if (commentsInput) {
      commentsInput.value = `Simulación: ${months} meses, inicial ${pct}% ($${down.toLocaleString('en-US')}), tasa ref. ${annualRate}%, cuota est. USD $${Math.ceil(monthly).toLocaleString('en-US')}/mes.`;
    }
    document.getElementById('fin-name')?.focus();
    showToast('Valores transferidos a la solicitud');
  });

  calc();
  return { selectVehicle };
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
      feedback.innerHTML = `<p class="cp-msg-err">Por favor ingrese nombre completo y teléfono.</p>`;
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
      feedback.innerHTML = `<p class="cp-msg-ok">Solicitud recibida. Un especialista revisará tu perfil en menos de 24 horas.</p>`;
      form.reset();
      submit.textContent = 'Solicitud enviada';
    } catch (err) {
      feedback.innerHTML = `<p class="cp-msg-err">${err.message}</p>`;
      submit.disabled = false;
      submit.textContent = 'Enviar solicitud';
    }
  });
}

/* ============================================================================
   AGENDAR CITA / TEST DRIVE GUIADO (#agendar-cita) — Warm Stone
   ============================================================================ */
function agendarCitaSectionHTML() {
  return `
<section id="agendar-cita" class="cp-section cp-section--stone" aria-label="Agendar cita o test drive">
  <div class="cp-container">
    <div class="cp-head reveal">
      <div>
        <span class="cp-eyebrow">Showroom Privado</span>
        <h2 class="cp-title">Agenda tu Test Drive</h2>
      </div>
      <p class="cp-head-note">Reserva guiada en 4 pasos · Confirmación manual por asesor</p>
    </div>

    <div class="cp-wizard reveal" id="visit-wizard">
      <div class="cp-wiz-progress" role="list" aria-label="Progreso de reserva">
        ${[
          { n: 1, label: 'Vehículo' },
          { n: 2, label: 'Fecha y hora' },
          { n: 3, label: 'Tus datos' },
          { n: 4, label: 'Confirmación' }
        ].map(s => `
          <button type="button" class="cp-wiz-step${s.n === 1 ? ' is-active' : ''}" data-wiz-jump="${s.n}" role="listitem">
            <span class="cp-wiz-num tabular">0${s.n}</span>
            <span class="cp-wiz-lbl">${s.label}</span>
          </button>`).join('')}
      </div>

      <div class="cp-wiz-body">
        <!-- STEP 1 -->
        <div class="cp-wiz-pane" data-wiz-pane="1">
          <div class="cp-wiz-pane-head">
            <h3>Paso 01 — Selecciona tu vehículo</h3>
            <input type="search" id="wiz-veh-search" class="cp-input cp-wiz-search" placeholder="Buscar marca o modelo...">
          </div>
          <div class="cp-wiz-veh-grid" id="wiz-veh-grid"></div>
        </div>

        <!-- STEP 2 -->
        <div class="cp-wiz-pane" data-wiz-pane="2" hidden>
          <div class="cp-wiz-pane-head">
            <h3>Paso 02 — Elige cuándo visitarnos</h3>
            <span class="cp-wiz-hint">Horarios sujetos a confirmación manual</span>
          </div>
          <div class="cp-wiz-date-grid">
            <div class="cp-field">
              <label class="cp-label" for="wiz-date">Fecha preferida *</label>
              <input type="date" id="wiz-date" class="cp-input tabular">
              <p id="wiz-date-note" class="cp-hint"></p>
            </div>
            <div class="cp-field">
              <span class="cp-label">Horario disponible *</span>
              <div class="cp-slot-grid" id="wiz-time-slots">
                ${['09:30 AM', '11:00 AM', '02:00 PM', '03:30 PM', '05:00 PM'].map(t => `
                  <button type="button" class="cp-slot-pill" data-slot="${t}">${t}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- STEP 3 -->
        <div class="cp-wiz-pane" data-wiz-pane="3" hidden>
          <div class="cp-wiz-pane-head">
            <h3>Paso 03 — Tus datos de contacto</h3>
          </div>
          <div class="cp-form-grid">
            <div class="cp-field-row">
              <div class="cp-field">
                <label class="cp-label" for="wiz-name">Nombre completo *</label>
                <input type="text" id="wiz-name" class="cp-input" placeholder="Tu nombre" autocomplete="name">
              </div>
              <div class="cp-field">
                <label class="cp-label" for="wiz-phone">Teléfono o WhatsApp *</label>
                <input type="tel" id="wiz-phone" class="cp-input" placeholder="+1 (809) 555-0000" autocomplete="tel">
              </div>
            </div>
            <div class="cp-field-row">
              <div class="cp-field">
                <label class="cp-label" for="wiz-email">Correo electrónico (opcional)</label>
                <input type="email" id="wiz-email" class="cp-input" placeholder="correo@ejemplo.com" autocomplete="email">
              </div>
              <div class="cp-field">
                <label class="cp-label" for="wiz-notes">Preferencia adicional (opcional)</label>
                <input type="text" id="wiz-notes" class="cp-input" placeholder="Ej. Prueba en ruta o revisión en taller">
              </div>
            </div>
          </div>
        </div>

        <!-- STEP 4 -->
        <div class="cp-wiz-pane" data-wiz-pane="4" hidden>
          <div class="cp-wiz-pane-head">
            <h3>Paso 04 — Confirma tu solicitud</h3>
          </div>
          <div id="wiz-summary" class="cp-wiz-summary"></div>
          <div id="wiz-feedback" class="cp-feedback" role="status" aria-live="polite"></div>
        </div>
      </div>

      <div class="cp-wiz-footer">
        <button type="button" class="cp-btn-secondary" id="wiz-prev" disabled>${icons.arrowLeft(14)} Anterior</button>
        <div class="cp-wiz-status-err" id="wiz-step-err" aria-live="polite"></div>
        <button type="button" class="cp-btn-primary" id="wiz-next">Continuar ${icons.arrowRight(14)}</button>
      </div>
    </div>
  </div>
</section>`;
}

function wireAgendarCita(root, allVehicles = []) {
  const avail = allVehicles.filter(v => v.status !== 'sold');
  const state = {
    step: 1,
    vehicleId: avail[0]?.id || '',
    date: '',
    time: '',
    name: '',
    phone: '',
    email: '',
    notes: ''
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('wiz-date');
  if (dateInput) {
    dateInput.min = todayStr;
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    dateInput.value = tomorrow;
    state.date = tomorrow;
  }

  const vehGrid = document.getElementById('wiz-veh-grid');
  const searchEl = document.getElementById('wiz-veh-search');
  const errEl = document.getElementById('wiz-step-err');
  const prevBtn = document.getElementById('wiz-prev');
  const nextBtn = document.getElementById('wiz-next');

  function renderVehGrid(query = '') {
    if (!vehGrid) return;
    const q = query.trim().toLowerCase();
    const list = avail.filter(v => !q || `${v.year} ${v.brand} ${v.model}`.toLowerCase().includes(q));
    if (!list.length) {
      vehGrid.innerHTML = `<p class="cp-hint">No encontramos unidades disponibles con ese criterio.</p>`;
      return;
    }
    vehGrid.innerHTML = list.slice(0, 8).map(v => `
      <button type="button" class="cp-wiz-veh-card${v.id === state.vehicleId ? ' is-selected' : ''}" data-wiz-veh="${v.id}">
        <img src="${v.images?.[0]?.image_url || ''}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">
        <div class="cp-wiz-veh-info">
          <span class="cp-comp-brand">${v.brand} · ${v.year}</span>
          <strong>${v.model}</strong>
          <span class="tabular">${formatPrice(v.price)}</span>
        </div>
      </button>`).join('');
    vehGrid.querySelectorAll('[data-wiz-veh]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.vehicleId = btn.dataset.wizVeh;
        renderVehGrid(searchEl?.value || '');
      });
    });
  }

  searchEl?.addEventListener('input', () => renderVehGrid(searchEl.value));

  dateInput?.addEventListener('change', () => {
    state.date = dateInput.value;
    const note = document.getElementById('wiz-date-note');
    if (note && state.date) {
      const day = new Date(state.date + 'T12:00:00').getDay();
      note.textContent = day === 0
        ? 'Domingos atendemos únicamente con cita previa confirmada.'
        : 'Horario habitual disponible sujeto a confirmación.';
    }
  });

  root.querySelectorAll('#wiz-time-slots .cp-slot-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.time = btn.dataset.slot;
      root.querySelectorAll('#wiz-time-slots .cp-slot-pill').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  function renderSummary() {
    const sumEl = document.getElementById('wiz-summary');
    if (!sumEl) return;
    const v = allVehicles.find(item => item.id === state.vehicleId);
    sumEl.innerHTML = `
      <div class="cp-wiz-sum-grid">
        <div class="cp-wiz-sum-veh">
          ${v?.images?.[0]?.image_url ? `<img src="${v.images[0].image_url}" alt="${v.brand} ${v.model}">` : ''}
          <div>
            <span class="cp-comp-brand">${v ? `${v.brand} · ${v.year}` : 'Unidad seleccionada'}</span>
            <strong>${v ? v.model : '—'}</strong>
            <span class="tabular">${v ? formatPrice(v.price) : ''}</span>
          </div>
        </div>
        <dl class="cp-wiz-sum-meta">
          <div><dt>Fecha y horario</dt><dd class="tabular">${state.date || '—'} · ${state.time || '—'}</dd></div>
          <div><dt>Solicitante</dt><dd>${state.name}</dd></div>
          <div><dt>Contacto</dt><dd>${state.phone}${state.email ? ` · ${state.email}` : ''}</dd></div>
          ${state.notes ? `<div><dt>Notas</dt><dd>${state.notes}</dd></div>` : ''}
        </dl>
      </div>
      <p class="cp-hint" style="margin-top:12px;">La disponibilidad final será confirmada manualmente por un asesor de Apex Motors.</p>`;
  }

  function goTo(stepNum) {
    state.step = stepNum;
    if (errEl) errEl.textContent = '';
    root.querySelectorAll('[data-wiz-pane]').forEach(p => {
      p.hidden = Number(p.dataset.wizPane) !== state.step;
    });
    root.querySelectorAll('[data-wiz-jump]').forEach(b => {
      const n = Number(b.dataset.wizJump);
      b.classList.toggle('is-active', n === state.step);
      b.classList.toggle('is-done', n < state.step);
    });
    if (prevBtn) prevBtn.disabled = state.step === 1;
    if (nextBtn) {
      nextBtn.innerHTML = state.step === 4
        ? `Confirmar solicitud ${icons.check(14)}`
        : `Continuar ${icons.arrowRight(14)}`;
    }
    if (state.step === 4) renderSummary();
  }

  function validateCurrent() {
    if (state.step === 1 && !state.vehicleId) return 'Selecciona una unidad para continuar.';
    if (state.step === 2 && (!state.date || !state.time)) return 'Elige una fecha y un horario.';
    if (state.step === 3) {
      state.name = document.getElementById('wiz-name')?.value?.trim() || '';
      state.phone = document.getElementById('wiz-phone')?.value?.trim() || '';
      state.email = document.getElementById('wiz-email')?.value?.trim() || '';
      state.notes = document.getElementById('wiz-notes')?.value?.trim() || '';
      if (!state.name || !state.phone) return 'Ingresa tu nombre y teléfono o WhatsApp.';
    }
    return '';
  }

  nextBtn?.addEventListener('click', async () => {
    if (state.step < 4) {
      const err = validateCurrent();
      if (err) { if (errEl) errEl.textContent = err; return; }
      goTo(state.step + 1);
      return;
    }

    const fb = document.getElementById('wiz-feedback');
    const v = allVehicles.find(item => item.id === state.vehicleId);
    nextBtn.disabled = true;
    nextBtn.textContent = 'Enviando…';
    try {
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: state.name,
          phone: state.phone,
          email: state.email,
          vehicle_id: state.vehicleId || null,
          lead_type: 'visit',
          message: `[TEST DRIVE] ${v ? `${v.year} ${v.brand} ${v.model}` : ''} — Fecha: ${state.date} ${state.time}${state.notes ? ` — Notas: ${state.notes}` : ''}`
        })
      });
      if (fb) fb.innerHTML = `<p class="cp-msg-ok">Solicitud de cita registrada. Un asesor confirmará tu horario a la brevedad.</p>`;
      nextBtn.textContent = 'Cita solicitada';
    } catch (err) {
      if (fb) fb.innerHTML = `<p class="cp-msg-err">${err.message}</p>`;
      nextBtn.disabled = false;
      nextBtn.innerHTML = `Confirmar solicitud ${icons.check(14)}`;
    }
  });

  prevBtn?.addEventListener('click', () => {
    if (state.step > 1) goTo(state.step - 1);
  });

  root.querySelectorAll('[data-wiz-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.wizJump);
      if (target < state.step) goTo(target);
    });
  });

  renderVehGrid();
}

/* ============================================================================
   PROCESO DE COMPRA VISUAL (#proceso) — Crisp White Interactive Timeline
   ============================================================================ */
function procesoCompraSectionHTML() {
  const stages = [
    { num: '01', icon: icons.search(18), title: 'Explora el inventario', desc: 'Filtra unidades certificadas por marca, carrocería, año y presupuesto.', cta: 'Ver inventario', target: 'inventario' },
    { num: '02', icon: icons.compare(18), title: 'Selecciona y compara', desc: 'Guarda tus favoritos y compara especificaciones lado a lado.', cta: 'Ir al comparador', target: 'comparador' },
    { num: '03', icon: icons.calendar(18), title: 'Coordina tu visita', desc: 'Agenda un test drive privado en showroom en menos de un minuto.', cta: 'Agendar cita', target: 'agendar-cita' },
    { num: '04', icon: icons.trendingUp(18), title: 'Evalúa opciones de pago', desc: 'Simula tu cuota o solicita tasación presencial por tu vehículo actual.', cta: 'Simular financiamiento', target: 'financiamiento' },
    { num: '05', icon: icons.fileText(18), title: 'Completa la documentación', desc: 'Nuestro equipo gestiona traspaso, verificación y trámites bancarios.', cta: 'Ver preguntas frecuentes', target: 'nosotros' },
    { num: '06', icon: icons.key(18), title: 'Recibe tu vehículo', desc: 'Entrega en galería o coordinada a domicilio con respaldo mecánico de 90 días.', cta: 'Contactar asesor', target: 'contacto' }
  ];

  return `
<section id="proceso" class="cp-section cp-section--white" aria-label="Proceso de compra">
  <div class="cp-container">
    <div class="cp-head reveal">
      <div>
        <span class="cp-eyebrow">Experiencia Guiada</span>
        <h2 class="cp-title">Tu Compra en 6 Etapas</h2>
      </div>
    </div>

    <div class="cp-timeline reveal" id="process-timeline">
      <div class="cp-tl-track" role="tablist" aria-label="Etapas de compra">
        ${stages.map((st, idx) => `
          <button type="button" class="cp-tl-node${idx === 0 ? ' is-active' : ''}" data-tl-idx="${idx}" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}">
            <span class="cp-tl-dot tabular">${st.num}</span>
            <span class="cp-tl-name">${st.title}</span>
          </button>`).join('')}
      </div>

      <div class="cp-tl-stage-card" id="process-stage-detail" aria-live="polite">
        ${stages.map((st, idx) => `
          <div class="cp-tl-detail" data-tl-panel="${idx}" ${idx === 0 ? '' : 'hidden'}>
            <div class="cp-tl-detail-left">
              <span class="cp-tl-icon-badge">${st.icon}</span>
              <div>
                <span class="cp-eyebrow">Etapa ${st.num}</span>
                <h3>${st.title}</h3>
                <p>${st.desc}</p>
              </div>
            </div>
            <a href="#${st.target}" class="cp-btn-primary" data-scroll="${st.target}">${st.cta} ${icons.arrowRight(14)}</a>
          </div>`).join('')}
      </div>
    </div>
  </div>
</section>`;
}

function wireProcesoCompra(root) {
  root.querySelectorAll('[data-tl-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = btn.dataset.tlIdx;
      root.querySelectorAll('[data-tl-idx]').forEach(b => {
        const on = b.dataset.tlIdx === idx;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      root.querySelectorAll('[data-tl-panel]').forEach(p => {
        p.hidden = p.dataset.tlPanel !== idx;
      });
    });
  });
}

/* ============================================================================
   TRADE-IN / RECIBIMOS TU VEHÍCULO (#trade-in) — Cool Graphite Tint
   ============================================================================ */
function tradeInSectionHTML() {
  return `
<section id="trade-in" class="cp-section cp-section--graphite" aria-label="Recibimos tu vehículo">
  <div class="cp-container">
    <div class="cp-two-col cp-trade-grid">
      <div class="reveal">
        <span class="cp-eyebrow">Trade-In</span>
        <h2 class="cp-title">Entrega tu Vehículo como Inicial</h2>
        <p class="cp-lead" style="margin-top:12px;">
          Evaluamos tu unidad actual para aplicarla directamente a la compra de tu próximo vehículo.
        </p>

        <div class="cp-trade-points">
          <div class="cp-trade-point">
            <span>${icons.shield(17)}</span>
            <div><strong>Inspección presencial</strong><small>La valoración definitiva se realiza tras revisión técnica física.</small></div>
          </div>
          <div class="cp-trade-point">
            <span>${icons.trendingUp(17)}</span>
            <div><strong>Aplicación inmediata</strong><small>Usa el valor acordado como parte del pago o inicial.</small></div>
          </div>
        </div>
      </div>

      <div class="cp-card reveal">
        <span class="cp-eyebrow">Solicitud de Tasación</span>
        <h3 class="cp-card-title">Datos de tu Unidad</h3>
        <form id="tradein-form" novalidate class="cp-form-grid">
          <div class="cp-field-row">
            <div class="cp-field">
              <label class="cp-label" for="ti-brand">Marca *</label>
              <input type="text" id="ti-brand" name="brand" class="cp-input" required placeholder="Ej. Toyota">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="ti-model">Modelo *</label>
              <input type="text" id="ti-model" name="model" class="cp-input" required placeholder="Ej. RAV4 Limited">
            </div>
          </div>
          <div class="cp-field-row">
            <div class="cp-field">
              <label class="cp-label" for="ti-year">Año *</label>
              <input type="number" id="ti-year" name="year" class="cp-input tabular" required min="1995" max="2027" placeholder="2021">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="ti-km">Kilometraje *</label>
              <input type="number" id="ti-km" name="mileage" class="cp-input tabular" required min="0" placeholder="45000">
            </div>
          </div>
          <div class="cp-field">
            <span class="cp-label">Condición general</span>
            <div class="cp-pill-group" id="ti-condition-pills">
              ${['Excelente', 'Muy buena', 'Buena', 'Requiere detalles'].map((c, i) => `
                <button type="button" class="cp-term-pill cp-term-pill--light${i === 0 ? ' is-active' : ''}" data-cond="${c}">${c}</button>`).join('')}
            </div>
            <input type="hidden" id="ti-condition" value="Excelente">
          </div>
          <div class="cp-field-row">
            <div class="cp-field">
              <label class="cp-label" for="ti-name">Tu nombre *</label>
              <input type="text" id="ti-name" name="name" class="cp-input" required placeholder="Nombre completo">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="ti-phone">Teléfono / WhatsApp *</label>
              <input type="tel" id="ti-phone" name="phone" class="cp-input" required placeholder="+1 (809) 555-0000">
            </div>
          </div>
          <button type="submit" class="cp-btn-primary" id="ti-submit">Solicitar tasación presencial</button>
          <div id="ti-feedback" class="cp-feedback" role="status" aria-live="polite"></div>
        </form>
      </div>
    </div>
  </div>
</section>`;
}

function wireTradeInForm(root) {
  root.querySelectorAll('#ti-condition-pills .cp-term-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const condEl = document.getElementById('ti-condition');
      if (condEl) condEl.value = btn.dataset.cond;
      root.querySelectorAll('#ti-condition-pills .cp-term-pill').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  document.getElementById('tradein-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const submit = document.getElementById('ti-submit');
    const feedback = document.getElementById('ti-feedback');
    const brand = form.querySelector('[name="brand"]').value.trim();
    const model = form.querySelector('[name="model"]').value.trim();
    const year = form.querySelector('[name="year"]').value.trim();
    const mileage = form.querySelector('[name="mileage"]').value.trim();
    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    const cond = document.getElementById('ti-condition')?.value || 'Excelente';

    if (!brand || !model || !year || !name || !phone) {
      feedback.innerHTML = `<p class="cp-msg-err">Completa marca, modelo, año, nombre y teléfono.</p>`;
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
          lead_type: 'contact',
          message: `[TRADE-IN] ${year} ${brand} ${model} — ${mileage || 'N/D'} km — Condición: ${cond}`
        })
      });
      feedback.innerHTML = `<p class="cp-msg-ok">Solicitud recibida. Coordinaremos la inspección presencial para entregarte una oferta formal.</p>`;
      form.reset();
      submit.textContent = 'Solicitud enviada';
    } catch (err) {
      feedback.innerHTML = `<p class="cp-msg-err">${err.message}</p>`;
      submit.disabled = false;
      submit.textContent = 'Solicitar tasación presencial';
    }
  });
}

/* ============================================================================
   NOSOTROS + FAQ INTERACTIVO (#nosotros) — Clean Smoke
   ============================================================================ */
function nosotrosSectionHTML() {
  const pillars = [
    { num: '01', t: 'Transparencia Documentada', d: 'Historial verificado y kilometraje certificado en cada unidad.' },
    { num: '02', t: 'Inspección de 150 Puntos', d: 'Auditoría técnica especializada antes de ingresar al showroom.' },
    { num: '03', t: 'Respaldo de 90 Días', d: 'Cobertura sobre tren motriz y sistemas principales.' },
    { num: '04', t: 'Curaduría Selectiva', d: 'Configuraciones y versiones con alto valor de reventa.' },
    { num: '05', t: 'Movilidad Eficiente', d: 'Portafolio creciente de motorizaciones híbridas y mild-hybrid.' },
    { num: '06', t: 'Atención Privada', d: 'Citas en showroom o entrega coordinada con total discreción.' }
  ];

  const faqCategories = [
    {
      id: 'compra',
      label: 'Compra y Garantía',
      items: [
        { q: '¿Qué incluye la inspección de 150 puntos?', a: 'Cada vehículo pasa por revisión mecánica, electrónica, tren motriz, carrocería y verificación documental antes de su publicación.' },
        { q: '¿Qué cobertura ofrece el respaldo mecánico?', a: 'Nuestras unidades cuentan con respaldo mecánico de 90 días sobre tren motriz y sistemas principales según los términos de entrega.' },
        { q: '¿Se puede realizar una revisión con mecánico externo?', a: 'Sí, coordinamos citas privadas en showroom para que tú o tu técnico de confianza evalúen la unidad.' }
      ]
    },
    {
      id: 'financiamiento',
      label: 'Financiamiento',
      items: [
        { q: '¿Los cálculos de la web son una aprobación bancaria?', a: 'No. La calculadora ofrece estimaciones referenciales. Las tasas, plazos y aprobación definitiva dependen de la entidad financiera.' },
        { q: '¿En qué tiempo reciben respuesta las pre-solicitudes?', a: 'Nuestro equipo financiero revisa tu perfil y coordina respuesta preliminar en menos de 24 horas hábiles.' }
      ]
    },
    {
      id: 'citas',
      label: 'Test Drive y Trade-In',
      items: [
        { q: '¿Cómo se confirman los horarios de test drive?', a: 'Al enviar tu reserva guiada, un asesor valida manualmente la disponibilidad de la unidad y confirma tu cita por teléfono o WhatsApp.' },
        { q: '¿Aceptan vehículos usados como parte del pago?', a: 'Sí. Completa el formulario de Trade-In y coordinaremos una inspección física presencial para emitir una tasación formal.' }
      ]
    }
  ];

  return `
<section id="nosotros" class="cp-section cp-section--smoke" aria-label="Sobre nosotros y preguntas frecuentes">
  <div class="cp-container">
    <div class="cp-head reveal">
      <div>
        <span class="cp-eyebrow">Nuestra Filosofía</span>
        <h2 class="cp-title">Excelencia Automotriz sin Concesiones</h2>
      </div>
      <div class="cp-head-pills">
        <div class="cp-metric-pill">
          <small>Trayectoria</small>
          <strong class="tabular">15+ años</strong>
        </div>
        <div class="cp-metric-pill">
          <small>Entregas</small>
          <strong class="tabular">350+</strong>
        </div>
      </div>
    </div>

    <div class="cp-story reveal">
      <div class="cp-story-copy">
        <span class="cp-eyebrow">El Origen</span>
        <h3 class="cp-story-title">Cada vehículo cuenta una historia de ingeniería.</h3>
        <p class="cp-story-p">
          Auditamos cada unidad en taller especializado antes de presentarla en galería, garantizando transparencia documental y estado mecánico superior.
        </p>
      </div>
      <div class="cp-story-media">
        <img src="/assets/vehicles/hero-prado.jpg" alt="Galería Apex Motors" loading="lazy">
      </div>
    </div>

    <div class="cp-pillars-wrap">
      <div class="cp-pillars reveal" role="list">
        ${pillars.map(p => `
          <div class="cp-pillar" role="listitem">
            <span class="cp-pillar-num tabular">${p.num}</span>
            <h4 class="cp-pillar-title">${p.t}</h4>
            <p class="cp-pillar-desc">${p.d}</p>
          </div>`).join('')}
      </div>
    </div>

    <!-- INTERACTIVE CATEGORIZED FAQ -->
    <div class="cp-faq-wrap reveal" id="faq-section">
      <div class="cp-faq-head">
        <div>
          <span class="cp-eyebrow">Respuestas Claras</span>
          <h3 class="cp-subtitle">Preguntas Frecuentes</h3>
        </div>
        <div class="cp-seg-tabs" role="tablist" aria-label="Categorías de preguntas frecuentes">
          ${faqCategories.map((c, idx) => `
            <button type="button" class="cp-seg-tab${idx === 0 ? ' is-active' : ''}" data-faq-cat="${c.id}" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}">${c.label}</button>`).join('')}
        </div>
      </div>

      ${faqCategories.map((c, idx) => `
        <div class="cp-faq-list" data-faq-panel="${c.id}" ${idx === 0 ? '' : 'hidden'}>
          ${c.items.map((item, qIdx) => `
            <div class="cp-faq-item${qIdx === 0 ? ' is-open' : ''}">
              <button type="button" class="cp-faq-q" aria-expanded="${qIdx === 0 ? 'true' : 'false'}">
                <span>${item.q}</span>
                ${icons.chevronDown(16)}
              </button>
              <div class="cp-faq-a"${qIdx === 0 ? '' : ' hidden'}>
                <p>${item.a}</p>
              </div>
            </div>`).join('')}
        </div>`).join('')}
    </div>
  </div>
</section>`;
}

function wireFaq(root) {
  root.querySelectorAll('[data-faq-cat]').forEach(tab => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.faqCat;
      root.querySelectorAll('[data-faq-cat]').forEach(t => {
        const on = t.dataset.faqCat === cat;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      root.querySelectorAll('[data-faq-panel]').forEach(p => {
        p.hidden = p.dataset.faqPanel !== cat;
      });
    });
  });

  root.querySelectorAll('.cp-faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.cp-faq-item');
      const answer = item?.querySelector('.cp-faq-a');
      const willOpen = !item?.classList.contains('is-open');
      item?.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (answer) answer.hidden = !willOpen;
    });
  });
}

/* ============================================================================
   CONTACTO SECTION (#contacto) — Deep Charcoal Architectural
   ============================================================================ */
function contactoSectionHTML(s) {
  const waHref = `https://wa.me/${s.whatsapp_number}?text=${encodeURIComponent('Hola, me gustaría recibir información sobre sus vehículos disponibles.')}`;
  const socials = [
    { name: 'Instagram', url: s.social_links?.instagram },
    { name: 'Facebook', url: s.social_links?.facebook },
    { name: 'YouTube', url: s.social_links?.youtube }
  ].filter(item => item.url && item.url !== '#');

  return `
<section id="contacto" class="cp-section cp-section--charcoal" aria-label="Contacto">
  <div class="cp-container">
    <div class="cp-head reveal">
      <div>
        <span class="cp-eyebrow cp-eyebrow--light">Atención Directa</span>
        <h2 class="cp-title cp-title--light">Visítanos o Escríbenos</h2>
      </div>
      <div class="cp-contact-quick-cta">
        <a href="${waHref}" target="_blank" rel="noopener" class="cp-btn-accent">${icons.whatsapp(16)} WhatsApp Directo</a>
        <a href="tel:${s.phone}" class="cp-btn-ghost-light">${icons.phone(15)} Llamar ahora</a>
      </div>
    </div>

    <div class="cp-two-col">
      <div class="cp-stack">
        <div class="cp-card cp-card--charcoal reveal">
          <span class="cp-eyebrow cp-eyebrow--light">Showroom</span>
          <h3 class="cp-card-title cp-card-title--light">Información de Contacto</h3>
          <dl class="cp-contact-list cp-contact-list--dark">
            <div class="cp-contact-item">
              <span class="cp-contact-icon cp-contact-icon--dark">${icons.mapPin(17)}</span>
              <div>
                <dt class="cp-label cp-label--light">Dirección</dt>
                <dd class="cp-contact-val cp-contact-val--light">${s.address}</dd>
              </div>
            </div>
            <div class="cp-contact-item">
              <span class="cp-contact-icon cp-contact-icon--dark">${icons.phone(17)}</span>
              <div>
                <dt class="cp-label cp-label--light">Teléfono</dt>
                <dd class="cp-contact-val cp-contact-val--light"><a href="tel:${s.phone}">${s.phone}</a></dd>
              </div>
            </div>
            <div class="cp-contact-item">
              <span class="cp-contact-icon cp-contact-icon--dark">${icons.mail(17)}</span>
              <div>
                <dt class="cp-label cp-label--light">Correo electrónico</dt>
                <dd class="cp-contact-val cp-contact-val--light"><a href="mailto:${s.email}">${s.email}</a></dd>
              </div>
            </div>
            <div class="cp-contact-item">
              <span class="cp-contact-icon cp-contact-icon--dark">${icons.clock(17)}</span>
              <div>
                <dt class="cp-label cp-label--light">Horarios</dt>
                <dd class="cp-contact-val cp-contact-val--light cp-contact-hours">
                  Lunes – Viernes: ${s.business_hours?.weekdays || '9:00 AM – 7:00 PM'}<br>
                  Sábado: ${s.business_hours?.saturday || '9:00 AM – 5:00 PM'}<br>
                  Domingo: ${s.business_hours?.sunday || 'Cita previa'}
                </dd>
              </div>
            </div>
          </dl>

          ${socials.length ? `
            <div class="cp-social-strip">
              <span class="cp-label cp-label--light">Canales Oficiales</span>
              <div class="cp-social-links">
                ${socials.map(soc => `<a href="${soc.url}" target="_blank" rel="noopener" class="cp-social-pill">${soc.name} ${icons.arrowRight(12)}</a>`).join('')}
              </div>
            </div>` : ''}
        </div>

        <div class="cp-card cp-card--charcoal cp-map-card reveal">
          <div class="cp-map-head cp-map-head--dark">
            <h4>Ubicación</h4>
            <span>Santo Domingo (Demo)</span>
          </div>
          <iframe
            title="Mapa de ubicación de Apex Motors"
            src="https://www.openstreetmap.org/export/embed.html?bbox=-69.946%2C18.462%2C-69.926%2C18.482&layer=mapnik"
            class="cp-map-frame"
            loading="lazy"></iframe>
        </div>
      </div>

      <div class="cp-card cp-card--elevated reveal">
        <span class="cp-eyebrow">Mensaje Directo</span>
        <h3 class="cp-card-title">Envíanos una Consulta</h3>
        <p class="cp-card-sub">¿Buscas un modelo específico o necesitas asesoría personalizada?</p>
        <form id="contact-form" novalidate class="cp-form-grid">
          <div class="cp-field">
            <label class="cp-label" for="c-name">Nombre completo *</label>
            <input type="text" id="c-name" name="name" class="cp-input" required placeholder="Su nombre completo" autocomplete="name">
          </div>
          <div class="cp-field">
            <label class="cp-label" for="c-phone">Teléfono *</label>
            <input type="tel" id="c-phone" name="phone" class="cp-input" required placeholder="+1 (809) 555-0000" autocomplete="tel">
          </div>
          <div class="cp-field">
            <label class="cp-label" for="c-email">Correo electrónico</label>
            <input type="email" id="c-email" name="email" class="cp-input" placeholder="correo@ejemplo.com" autocomplete="email">
          </div>
          <div class="cp-field">
            <label class="cp-label" for="c-msg">Mensaje *</label>
            <textarea id="c-msg" name="message" class="cp-input cp-textarea" rows="4" required placeholder="Cuéntanos cómo podemos ayudarte..."></textarea>
          </div>
          <button type="submit" class="cp-btn-primary" id="c-submit">Enviar mensaje</button>
          <div id="c-feedback" class="cp-feedback" role="status" aria-live="polite"></div>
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
      feedback.innerHTML = `<p class="cp-msg-err">Complete nombre, teléfono y mensaje.</p>`;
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
      feedback.innerHTML = `<p class="cp-msg-ok">Mensaje enviado correctamente. Te contactaremos pronto.</p>`;
      form.reset();
      submit.textContent = 'Mensaje enviado';
    } catch (err) {
      feedback.innerHTML = `<p class="cp-msg-err">${err.message}</p>`;
      submit.disabled = false;
      submit.textContent = 'Enviar mensaje';
    }
  });
}

export function footerHTML(variant = 'dark') {
  const s = getSettings();
  const isLight = variant === 'light';
  const navItems = [
    { href: '#inicio', scroll: 'inicio', label: 'Inicio' },
    { href: '#inventario', scroll: 'inventario', label: 'Inventario' },
    { href: '#financiamiento', scroll: 'financiamiento', label: 'Financiamiento' },
    { href: '#nosotros', scroll: 'nosotros', label: 'Nosotros' },
    { href: '#contacto', scroll: 'contacto', label: 'Contacto' }
  ];
  return `
<footer class="site-footer${isLight ? ' site-footer--light' : ''}" role="contentinfo">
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
