/**
 * HOME PAGE — Preserved Cinematic Hero Carousel + Editorial Below-Hero Sections
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings } from '../app.js';
import { initHeroCarousel } from '../heroCarousel.js';
import { icons } from '../icons.js';

export async function renderHome() {
  const root = document.getElementById('app-root');
  root.innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;

  let vehicles = [];
  try {
    const r = await apiFetch('/api/vehicles?featured=true&sort=newest');
    vehicles = r.vehicles || [];
  } catch {}

  if (vehicles.length < 3) {
    try {
      const r = await apiFetch('/api/vehicles?sort=newest');
      vehicles = r.vehicles || [];
    } catch {}
  }

  const heroSlides = vehicles.slice(0, 6);
  const featuredCards = vehicles.slice(0, 6);

  root.innerHTML = heroHTML(heroSlides) + quickSearchHTML() + featuredHTML(featuredCards) + brandsHTML() + statsHTML() + footerHTML();

  const heroStage = root.querySelector('.hero-stage');
  if (heroStage && heroSlides.length) {
    const cleanup = initHeroCarousel(heroStage, heroSlides, {
      onSelectVehicle: (slug) => {
        window.history.pushState({}, '', '/inventario/' + slug);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    });
    requestAnimationFrame(() => heroStage.classList.remove('pending'));

    root.querySelector('#quick-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const params = new URLSearchParams();
      for (const [k, v] of fd.entries()) if (v && v !== 'all') params.set(k, v);
      const qs = params.toString();
      window.history.pushState({}, '', qs ? `/inventario?${qs}` : '/inventario');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    wireVehicleCards(root);
    wireBrandFilter(root);
    wireScrollReveal(root);
    return cleanup;
  }

  wireVehicleCards(root);
  wireBrandFilter(root);
  wireScrollReveal(root);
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

function wireBrandFilter(root) {
  root.querySelectorAll('.brand-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.history.pushState({}, '', `/inventario?brand=${encodeURIComponent(btn.dataset.brand)}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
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
<section class="hero-stage pending tier-wide" role="region" aria-roledescription="carousel" aria-label="Vehículos destacados" style="background:${first.hero_color || '#1a2332'}">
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
      <a href="/inventario" class="btn-ghost-link" data-nav-to="/inventario">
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

export function footerHTML() {
  const s = getSettings();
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
        ${['/', '/inventario', '/financiamiento', '/nosotros', '/contacto'].map((r, i) =>
          `<a href="${r}" style="display:block;color:var(--text-secondary);font-size:13.5px;padding:5px 0;transition:color .2s;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color=''">
            ${['Inicio', 'Inventario', 'Financiamiento', 'Nosotros', 'Contacto'][i]}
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
