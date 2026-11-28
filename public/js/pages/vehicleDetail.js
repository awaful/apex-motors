/**
 * VEHICLE DETAIL PAGE — Editorial Product Presentation
 * Swipeable gallery, Lightbox zoom, SVG technical grid, calculator, conversion & related units.
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings, showToast, openLightbox } from '../app.js';
import { icons } from '../icons.js';
import { footerHTML } from './home.js';

let currentImageIdx = 0;
let images = [];

export async function renderVehicleDetail(slug) {
  const root = document.getElementById('app-root');
  root.innerHTML = `<div class="page-loading" style="padding-top:72px;"><div class="spinner"></div></div>`;

  let vehicle, related;
  try {
    const r = await apiFetch(`/api/vehicles/${slug}`);
    vehicle = r.vehicle;
    related = r.related || [];
  } catch {
    root.innerHTML = `<div class="page-section" style="padding-top:120px;text-align:center;">
      <p style="color:var(--text-secondary);">Unidad no encontrada en el inventario.</p>
      <a href="/inventario" class="btn-secondary" style="margin-top:20px;" data-nav-to="/inventario">Volver a la colección</a>
    </div>`;
    return;
  }

  images = vehicle.images || [];
  currentImageIdx = 0;
  document.title = `${vehicle.year} ${vehicle.brand} ${vehicle.model} | Apex Motors`;

  root.innerHTML = detailHTML(vehicle, related) + footerHTML();
  return wireDetail(root, vehicle);
}

function detailHTML(v, related) {
  const img = images[0]?.image_url || '';
  const isSold = v.status === 'sold';
  const statusLabel = getStatusLabel(v.status);
  const s = getSettings();
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model} ${v.version || ''} (${formatPrice(v.price)}). ¿Podrían darme más información? Ref: ${v.slug}`);

  return `
<div class="page-shell">
  <!-- EDITORIAL HERO & GALLERY -->
  <section class="vdp-hero">
    <div class="vdp-hero-inner">
      <nav style="display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-secondary);margin-bottom:24px;" aria-label="Ruta de navegación">
        <a href="/inventario" data-nav-to="/inventario" style="transition:color .2s;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color=''">Inventario</a>
        <span aria-hidden="true">/</span>
        <span style="color:var(--text-primary);">${v.brand} ${v.model}</span>
      </nav>

      <div class="vdp-grid">
        <!-- DOMINANT GALLERY -->
        <div>
          <div class="gallery-main" id="gallery-main" role="region" aria-label="Galería de ${v.brand} ${v.model}">
            ${img
              ? `<img id="gallery-main-img" src="${img}" alt="${v.year} ${v.brand} ${v.model}">`
              : `<div style="height:100%;display:grid;place-items:center;color:var(--text-muted);font-size:12px;letter-spacing:.12em;text-transform:uppercase;">Sin fotografía disponible</div>`
            }
            ${images.length > 1 ? `
              <button class="gallery-nav-btn prev" id="gallery-prev" aria-label="Foto anterior">${icons.arrowLeft(16)}</button>
              <button class="gallery-nav-btn next" id="gallery-next" aria-label="Foto siguiente">${icons.arrowRight(16)}</button>` : ''}
            <div style="position:absolute;top:14px;left:14px;">
              <span class="status-badge status-${v.status}"><span class="status-dot"></span>${statusLabel}</span>
            </div>
            ${img ? `<div aria-hidden="true" style="position:absolute;bottom:14px;right:14px;background:rgba(9,9,9,.72);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);color:#fff;padding:6px 12px;border-radius:2px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;display:inline-flex;align-items:center;gap:6px;pointer-events:none;">${icons.maximize(13)} Ampliar</div>` : ''}
          </div>

          ${images.length > 1 ? `
          <div class="gallery-thumbs" id="gallery-thumbs" role="list" aria-label="Miniaturas">
            ${images.map((im, i) => `
              <button class="gallery-thumb ${i === 0 ? 'active' : ''}" data-idx="${i}" role="listitem" aria-label="Foto ${i + 1}">
                <img src="${im.image_url}" alt="Vista ${i + 1} de ${v.brand} ${v.model}" loading="lazy">
              </button>`).join('')}
          </div>` : ''}
        </div>

        <!-- COMMERCIAL HEADER & CONVERSION -->
        <div class="vdp-aside">
          <div>
            <p class="eyebrow" style="margin-bottom:10px;">${v.brand} · ${v.year} · ${v.body_type}</p>
            <h1 class="display-title" style="font-size:clamp(30px,3.2vw,44px);">${v.model}</h1>
            <p style="color:var(--text-secondary);font-size:15px;margin-top:6px;">${v.version || ''}</p>
          </div>

          <div class="vdp-price-block">
            <div>
              <small style="display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.14em;color:var(--text-secondary);">Precio de lista</small>
              <strong class="tabular" style="font-family:var(--font-display);font-size:32px;font-weight:600;letter-spacing:-0.02em;">${formatPrice(v.price)}</strong>
            </div>
            <div style="text-align:right;">
              <small style="display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.14em;color:var(--text-secondary);">Recorrido</small>
              <strong class="tabular" style="font-size:15px;font-weight:500;">${formatMileage(v.mileage)}</strong>
            </div>
          </div>

          ${v.description ? `<p style="color:var(--text-secondary);font-size:14.5px;line-height:1.7;">${v.description}</p>` : ''}

          ${isSold ? `
          <div style="padding:20px;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.28);border-radius:var(--radius-sm);">
            <p style="color:#fca5a5;font-weight:600;font-size:14px;">Esta unidad ha sido vendida y no acepta nuevas solicitudes de compra.</p>
            <a href="/inventario" class="btn-secondary" style="margin-top:14px;width:100%;" data-nav-to="/inventario">Explorar unidades disponibles</a>
          </div>` : `
          <div style="display:grid;gap:10px;">
            <a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="btn-primary" style="width:100%;height:50px;">
              ${icons.whatsapp(17)} Consultar por WhatsApp
            </a>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <a href="tel:${s.phone}" class="btn-secondary">${icons.phone(15)} Llamar</a>
              <button type="button" class="btn-secondary" id="btn-visit">${icons.calendar(15)} Agendar visita</button>
            </div>
            <button type="button" class="btn-secondary" id="btn-share">${icons.share(15)} Compartir ficha</button>
          </div>`}
        </div>
      </div>
    </div>
  </section>

  <!-- TECHNICAL SPECIFICATIONS MATRIX -->
  <section class="page-section" style="padding-top:64px;padding-bottom:48px;">
    <div class="section-header" style="margin-bottom:28px;">
      <div>
        <span class="eyebrow">Ficha Técnica</span>
        <h2 class="section-title">Especificaciones de la Unidad</h2>
      </div>
    </div>
    <div class="vdp-tech-grid">
      ${techCell(icons.zap(15), 'Motorización', v.engine || 'N/D')}
      ${techCell(icons.cog(15), 'Transmisión', v.transmission)}
      ${techCell(icons.compass(15), 'Tracción', v.drivetrain)}
      ${techCell(icons.fuel(15), 'Combustible', v.fuel_type)}
      ${techCell(icons.gauge(15), 'Kilometraje', formatMileage(v.mileage))}
      ${techCell(icons.calendar(15), 'Año', v.year)}
      ${techCell(icons.palette(15), 'Color exterior', v.exterior_color || 'N/D')}
      ${techCell(icons.layers(15), 'Color interior', v.interior_color || 'N/D')}
      ${techCell(icons.shield(15), 'Código VIN', v.vin || 'Bajo solicitud')}
    </div>
  </section>

  <!-- FINANCING CALCULATOR & INQUIRY -->
  <section class="page-section" style="padding-top:24px;padding-bottom:72px;">
    <div class="two-col-grid" style="align-items:start;">
      <div class="calc-box">
        <span class="eyebrow">Simulador Financiero</span>
        <h2 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Calculadora de Cuota Estimada</h2>
        <p style="font-size:13px;color:var(--text-secondary);margin-bottom:24px;">Cálculo referencial. Las condiciones definitivas dependen de la entidad financiera.</p>

        <div style="display:grid;gap:14px;">
          <div class="field-group">
            <label class="field-label" for="calc-price">Precio del vehículo (USD)</label>
            <input type="number" id="calc-price" class="field-control tabular" value="${v.price}" min="0" step="1000">
          </div>
          <div class="field-group">
            <label class="field-label" for="calc-down">Inicial disponible (USD)</label>
            <input type="number" id="calc-down" class="field-control tabular" value="${Math.round(v.price * 0.2)}" min="0" step="1000">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div class="field-group">
              <label class="field-label" for="calc-months">Plazo</label>
              <select id="calc-months" class="field-control">
                <option value="24">24 meses</option>
                <option value="36">36 meses</option>
                <option value="48" selected>48 meses</option>
                <option value="60">60 meses</option>
                <option value="72">72 meses</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="calc-rate">Tasa anual (%)</label>
              <input type="number" id="calc-rate" class="field-control tabular" value="12" min="1" max="40" step="0.5">
            </div>
          </div>
        </div>

        <div class="calc-result" aria-live="polite">
          <div>
            <small style="font-size:11px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.1em;">Cuota mensual estimada</small>
            <p class="tabular" id="calc-monthly" style="font-family:var(--font-display);font-size:28px;font-weight:600;margin-top:4px;">USD $—</p>
          </div>
          <div style="text-align:right;">
            <small style="font-size:11px;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.1em;">Capital a financiar</small>
            <p class="tabular" id="calc-financed" style="font-size:15px;font-weight:600;margin-top:4px;">—</p>
          </div>
        </div>
      </div>

      ${!isSold ? `
      <div class="panel-box" id="inquiry-form-box">
        <span class="eyebrow">Asesoría Privada</span>
        <h2 id="inquiry-title" style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Solicitar información o visita</h2>
        <p style="font-size:13px;color:var(--text-secondary);margin-bottom:22px;">Un asesor especializado se pondrá en contacto contigo a la brevedad.</p>
        <form id="inquiry-form" novalidate style="display:grid;gap:14px;">
          <input type="hidden" name="vehicle_id" value="${v.id}">
          <input type="hidden" name="lead_type" id="inquiry-type" value="vehicle_inquiry">
          <div class="field-group">
            <label class="field-label" for="inq-name">Nombre completo *</label>
            <input type="text" id="inq-name" name="name" class="field-control" required placeholder="Su nombre" autocomplete="name">
          </div>
          <div class="field-group">
            <label class="field-label" for="inq-phone">Teléfono *</label>
            <input type="tel" id="inq-phone" name="phone" class="field-control" required placeholder="+1 (809) 555-0000" autocomplete="tel">
          </div>
          <div class="field-group">
            <label class="field-label" for="inq-email">Correo electrónico</label>
            <input type="email" id="inq-email" name="email" class="field-control" placeholder="correo@ejemplo.com" autocomplete="email">
          </div>
          <div class="field-group">
            <label class="field-label" for="inq-msg">Mensaje</label>
            <textarea id="inq-msg" name="message" class="field-control" rows="3" placeholder="Horario preferido o consulta específica..."></textarea>
          </div>
          <button type="submit" class="btn-primary" id="inq-submit" style="width:100%;">Enviar solicitud</button>
          <div id="inq-feedback" role="status" aria-live="polite"></div>
        </form>
      </div>` : `
      <div class="panel-box">
        <span class="eyebrow">Estado de Unidad</span>
        <h2 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:10px;">Unidad Vendida</h2>
        <p style="color:var(--text-secondary);font-size:14px;line-height:1.7;">Este vehículo ya fue entregado. Podemos ayudarte a localizar una unidad equivalente bajo pedido o explorar nuestro inventario actual.</p>
        <a href="/contacto" class="btn-secondary" style="margin-top:20px;" data-nav-to="/contacto">Solicitar búsqueda personalizada</a>
      </div>`}
    </div>
  </section>

  <!-- RELATED VEHICLES -->
  ${related.length ? `
  <section style="border-top:1px solid var(--border-subtle);background:var(--bg-gallery);">
    <div class="page-section">
      <div class="section-header">
        <div>
          <span class="eyebrow">Alternativas en Showroom</span>
          <h2 class="section-title">Unidades Relacionadas</h2>
        </div>
        <a href="/inventario" class="btn-ghost-link" data-nav-to="/inventario">Ver todo ${icons.arrowRight(14)}</a>
      </div>
      <div class="vehicle-grid" role="list">
        ${related.map(relatedCardHTML).join('')}
      </div>
    </div>
  </section>` : ''}
</div>`;
}

function techCell(icon, label, value) {
  return `
<div class="vdp-tech-cell">
  <span class="vdp-tech-label">${icon} ${label}</span>
  <strong class="vdp-tech-value tabular">${value}</strong>
</div>`;
}

function relatedCardHTML(v) {
  const img = v.images?.[0]?.image_url || '';
  return `
<article class="unit-tile" role="listitem">
  <a href="/inventario/${v.slug}" class="unit-media" data-nav-to="/inventario/${v.slug}">
    ${img ? `<img src="${img}" alt="${v.year} ${v.brand} ${v.model}" loading="lazy">` : `<div style="height:100%;background:#111114;display:grid;place-items:center;color:var(--text-muted);font-size:11px;text-transform:uppercase;">Sin fotografía</div>`}
    <div class="unit-media-overlay">
      <span class="status-badge status-${v.status}"><span class="status-dot"></span>${getStatusLabel(v.status)}</span>
    </div>
  </a>
  <div class="unit-content">
    <div class="unit-head">
      <div>
        <p class="unit-brand">${v.brand} · ${v.year}</p>
        <h3 class="unit-title"><a href="/inventario/${v.slug}" data-nav-to="/inventario/${v.slug}">${v.model}</a></h3>
      </div>
      <p class="unit-price tabular">${formatPrice(v.price)}</p>
    </div>
    <div class="unit-actions">
      <a href="/inventario/${v.slug}" class="btn-ghost-link" data-nav-to="/inventario/${v.slug}">Explorar unidad ${icons.arrowRight(14)}</a>
    </div>
  </div>
</article>`;
}

function wireDetail(root, vehicle) {
  const mainImg = root.querySelector('#gallery-main-img');
  const galleryMain = root.querySelector('#gallery-main');
  const thumbs = root.querySelectorAll('.gallery-thumb');

  function setImage(idx) {
    if (!images[idx]) return;
    currentImageIdx = idx;
    if (mainImg) {
      mainImg.src = images[idx].image_url;
      mainImg.alt = `Vista ${idx + 1} del ${vehicle.brand} ${vehicle.model}`;
    }
    thumbs.forEach((t, i) => t.classList.toggle('active', i === idx));
  }

  root.querySelector('#gallery-prev')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setImage((currentImageIdx - 1 + images.length) % images.length);
  });
  root.querySelector('#gallery-next')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setImage((currentImageIdx + 1) % images.length);
  });
  thumbs.forEach(t => t.addEventListener('click', () => setImage(Number(t.dataset.idx))));

  // Touch swipe on gallery
  let touchX = null;
  galleryMain?.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  galleryMain?.addEventListener('touchend', (e) => {
    if (touchX === null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 40) {
      setImage(dx < 0 ? (currentImageIdx + 1) % images.length : (currentImageIdx - 1 + images.length) % images.length);
    }
  });

  galleryMain?.addEventListener('click', () => {
    if (images[currentImageIdx]) openLightbox(images[currentImageIdx].image_url, `${vehicle.brand} ${vehicle.model}`);
  });

  const kbHandler = (e) => {
    if (images.length < 2) return;
    if (e.key === 'ArrowLeft') setImage((currentImageIdx - 1 + images.length) % images.length);
    if (e.key === 'ArrowRight') setImage((currentImageIdx + 1) % images.length);
  };
  document.addEventListener('keydown', kbHandler);

  function calc() {
    const price = Number(document.getElementById('calc-price')?.value || 0);
    const down = Number(document.getElementById('calc-down')?.value || 0);
    const months = Number(document.getElementById('calc-months')?.value || 48);
    const rate = Number(document.getElementById('calc-rate')?.value || 12) / 100 / 12;
    const principal = Math.max(0, price - down);
    const monthly = rate > 0
      ? principal * (rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1)
      : principal / months;
    document.getElementById('calc-monthly').textContent = `USD $${Math.ceil(monthly).toLocaleString('en-US')}`;
    document.getElementById('calc-financed').textContent = formatPrice(principal);
  }
  ['calc-price', 'calc-down', 'calc-months', 'calc-rate'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', calc);
  });
  calc();

  root.querySelector('#btn-visit')?.addEventListener('click', () => {
    const box = root.querySelector('#inquiry-form-box');
    const title = root.querySelector('#inquiry-title');
    const type = root.querySelector('#inquiry-type');
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (title) title.textContent = 'Agendar visita privada al showroom';
    if (type) type.value = 'visit';
  });

  root.querySelector('#btn-share')?.addEventListener('click', () => {
    const url = location.href;
    if (navigator.share) {
      navigator.share({ title: `${vehicle.year} ${vehicle.brand} ${vehicle.model}`, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url).then(() => showToast('Enlace copiado al portapapeles'));
    }
  });

  root.querySelector('#inquiry-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const submitBtn = form.querySelector('#inq-submit');
    const feedback = form.querySelector('#inq-feedback');
    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    if (!name || !phone) {
      feedback.innerHTML = `<p style="color:#fca5a5;font-size:13px;">Complete su nombre y teléfono para continuar.</p>`;
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando solicitud…';
    try {
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          email: form.querySelector('[name="email"]')?.value?.trim() || '',
          vehicle_id: form.querySelector('[name="vehicle_id"]')?.value || '',
          lead_type: form.querySelector('[name="lead_type"]')?.value || 'vehicle_inquiry',
          message: form.querySelector('[name="message"]')?.value?.trim() || ''
        })
      });
      feedback.innerHTML = `<p style="color:#6ee7b7;font-size:13px;">Solicitud registrada correctamente. Un asesor se comunicará pronto.</p>`;
      form.querySelectorAll('input:not([type=hidden]),textarea').forEach(el => { el.value = ''; });
      submitBtn.textContent = 'Solicitud enviada';
    } catch (err) {
      feedback.innerHTML = `<p style="color:#fca5a5;font-size:13px;">${err.message}</p>`;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Enviar solicitud';
    }
  });

  root.querySelectorAll('[data-nav-to]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.pushState({}, '', el.dataset.navTo);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
  });

  return () => document.removeEventListener('keydown', kbHandler);
}
