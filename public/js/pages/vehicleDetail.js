/**
 * VEHICLE DETAIL PAGE — Clean Premium Automotive Presentation
 * Protagonist gallery, lightbox zoom, technical specifications, equipment,
 * financing simulator, private inquiry & related units.
 * Zero emojis anywhere.
 */
import { apiFetch, formatPrice, formatMileage, getStatusLabel, getSettings, showToast, openLightbox } from '../app.js';
import { icons } from '../icons.js';
import { footerHTML, catalogCardHTML } from './home.js';
import { isFavorite, toggleFavorite, isCompared, toggleCompare } from '../userPrefs.js';

let currentImageIdx = 0;
let images = [];

export async function renderVehicleDetail(slug) {
  const root = document.getElementById('app-root');
  root.innerHTML = `
    <div class="vdp-loading">
      <div class="vdp-spinner"></div>
    </div>`;

  let vehicle, related;
  try {
    const r = await apiFetch(`/api/vehicles/${slug}`);
    vehicle = r.vehicle;
    related = r.related || [];
  } catch {
    root.innerHTML = `
      <div class="cp-section cp-section--smoke" style="padding-top:128px;min-height:70vh;">
        <div class="cp-container">
          <div class="inv-empty-state">
            <p class="inv-empty-title">Unidad no encontrada</p>
            <p class="inv-empty-sub">Este vehículo no se encuentra disponible en el inventario actual.</p>
            <a href="/inventario" class="inv-empty-btn" style="display:inline-flex;align-items:center;" data-nav-to="/inventario">Volver a la colección</a>
          </div>
        </div>
      </div>` + footerHTML('light');
    root.querySelectorAll('[data-nav-to]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        window.history.pushState({}, '', el.dataset.navTo);
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
    });
    return;
  }

  images = vehicle.images || [];
  currentImageIdx = 0;
  document.title = `${vehicle.year} ${vehicle.brand} ${vehicle.model} | Apex Motors`;

  root.innerHTML = detailHTML(vehicle, related) + footerHTML('light');
  return wireDetail(root, vehicle);
}

function detailHTML(v, related) {
  const img = images[0]?.image_url || '';
  const isSold = v.status === 'sold';
  const statusLabel = getStatusLabel(v.status);
  const s = getSettings();
  const tint = v.hero_color || '#34465A';
  const waMsg = encodeURIComponent(`Hola, estoy interesado en el ${v.year} ${v.brand} ${v.model} ${v.version || ''} (${formatPrice(v.price)}). ¿Podrían darme más información? Ref: ${v.slug}`);
  const features = Array.isArray(v.features) ? v.features.filter(Boolean) : [];

  return `
<div class="vdp-page">
  <div class="vdp-ambient-top" style="--vdp-tint:${tint};" aria-hidden="true"></div>

  <!-- HERO & GALLERY -->
  <section class="vdp-hero">
    <div class="cp-container">
      <nav class="vdp-breadcrumb" aria-label="Ruta de navegación">
        <a href="/inventario" data-nav-to="/inventario">${icons.arrowLeft(14)} Inventario</a>
        <span aria-hidden="true">/</span>
        <span>${v.brand} ${v.model}</span>
      </nav>

      <div class="vdp-grid">
        <!-- PROTAGONIST GALLERY -->
        <div class="vdp-gallery-col">
          <div class="vdp-stage" id="gallery-main" role="region" aria-label="Galería de ${v.brand} ${v.model}" style="--vdp-tint:${tint};">
            <div class="vdp-stage-tint" aria-hidden="true"></div>
            ${img
              ? `<img id="gallery-main-img" class="vdp-main-img" src="${img}" alt="${v.year} ${v.brand} ${v.model}">`
              : `<div class="vdp-no-img">Sin fotografía disponible</div>`
            }
            ${images.length > 1 ? `
              <button type="button" class="vdp-nav-btn vdp-nav-btn--prev" id="gallery-prev" aria-label="Foto anterior">${icons.arrowLeft(16)}</button>
              <button type="button" class="vdp-nav-btn vdp-nav-btn--next" id="gallery-next" aria-label="Foto siguiente">${icons.arrowRight(16)}</button>` : ''}
            <span class="vcard-status vcard-status--${v.status} vdp-status-pill">
              <span class="vcard-status-dot" aria-hidden="true"></span>${statusLabel}
            </span>
            ${img ? `<span class="vdp-zoom-pill" aria-hidden="true">${icons.maximize(13)} Ampliar</span>` : ''}
            ${images.length > 1 ? `<span class="vdp-swipe-hint" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg> Desliza para navegar</span>` : ''}
          </div>

          ${images.length > 1 ? `
          <div class="vdp-thumbs" id="gallery-thumbs" role="list" aria-label="Miniaturas">
            ${images.map((im, i) => `
              <button type="button" class="vdp-thumb ${i === 0 ? 'is-active' : ''}" data-idx="${i}" role="listitem" aria-label="Foto ${i + 1}">
                <img src="${im.image_url}" alt="Vista ${i + 1} de ${v.brand} ${v.model}" loading="lazy">
              </button>`).join('')}
          </div>` : ''}
        </div>

        <!-- COMMERCIAL SUMMARY CARD -->
        <aside class="vdp-summary-card">
          <div class="vdp-summary-head">
            <span class="cp-eyebrow">${v.brand} · ${v.year} · ${v.body_type || 'Showroom'}</span>
            <h1 class="vdp-title">${v.model}</h1>
            ${v.version ? `<p class="vdp-version">${v.version}</p>` : ''}
          </div>

          <div class="vdp-price-card">
            <div>
              <small class="vdp-price-kicker">Precio de lista</small>
              <strong class="vdp-price tabular">${formatPrice(v.price)}</strong>
            </div>
            <div class="vdp-mileage-box">
              <small class="vdp-price-kicker">Recorrido</small>
              <strong class="vdp-mileage tabular">${formatMileage(v.mileage)}</strong>
            </div>
          </div>

          ${v.description ? `<p class="vdp-desc">${v.description}</p>` : ''}

          ${isSold ? `
          <div class="vdp-sold-box">
            <p>Esta unidad ha sido vendida y no acepta nuevas solicitudes de compra.</p>
            <a href="/inventario" class="cp-btn-secondary" data-nav-to="/inventario">Explorar unidades disponibles</a>
          </div>` : `
          <div class="vdp-actions">
            <a href="https://wa.me/${s.whatsapp_number}?text=${waMsg}" target="_blank" rel="noopener" class="cp-btn-primary">
              ${icons.whatsapp(17)} Consultar por WhatsApp
            </a>
            <div class="vdp-actions-row">
              <a href="tel:${s.phone}" class="cp-btn-secondary">${icons.phone(15)} Llamar</a>
              <button type="button" class="cp-btn-secondary" id="btn-visit">${icons.calendar(15)} Agendar visita</button>
            </div>
            <div class="vdp-utility-row">
              <button type="button" class="vdp-share-btn${isFavorite(v.id) ? ' is-active' : ''}" id="btn-vdp-fav" aria-pressed="${isFavorite(v.id) ? 'true' : 'false'}">
                ${icons.heart(14)} <span>${isFavorite(v.id) ? 'En favoritos' : 'Guardar'}</span>
              </button>
              <button type="button" class="vdp-share-btn${isCompared(v.id) ? ' is-active' : ''}" id="btn-vdp-cmp" aria-pressed="${isCompared(v.id) ? 'true' : 'false'}">
                ${icons.compare(14)} <span>${isCompared(v.id) ? 'En comparador' : 'Comparar'}</span>
              </button>
              <button type="button" class="vdp-share-btn" id="btn-share">${icons.share(14)} Compartir</button>
            </div>
          </div>`}
        </aside>
      </div>
    </div>
  </section>

  <!-- TECHNICAL SPECIFICATIONS -->
  <section class="cp-section cp-section--white cp-section--compact">
    <div class="cp-container">
      <div class="cp-subhead reveal">
        <span class="cp-eyebrow">Ficha Técnica</span>
        <h2 class="cp-subtitle">Especificaciones de la Unidad</h2>
      </div>
      <div class="vdp-tech-grid reveal">
        ${techCell(icons.zap(15), 'Motorización', v.engine || 'N/D')}
        ${techCell(icons.cog(15), 'Transmisión', v.transmission || 'N/D')}
        ${techCell(icons.compass(15), 'Tracción', v.drivetrain || 'N/D')}
        ${techCell(icons.fuel(15), 'Combustible', v.fuel_type || 'N/D')}
        ${techCell(icons.gauge(15), 'Kilometraje', formatMileage(v.mileage))}
        ${techCell(icons.calendar(15), 'Año', v.year)}
        ${techCell(icons.palette(15), 'Color exterior', v.exterior_color || 'N/D')}
        ${techCell(icons.layers(15), 'Color interior', v.interior_color || 'N/D')}
        ${techCell(icons.shield(15), 'Código VIN', v.vin || 'Bajo solicitud')}
      </div>

      ${features.length ? `
      <div class="vdp-features-wrap reveal">
        <span class="cp-eyebrow">Equipamiento Destacado</span>
        <div class="vdp-features-grid">
          ${features.map(f => `<span class="vdp-feature-pill">${icons.check(13)} ${f}</span>`).join('')}
        </div>
      </div>` : ''}
    </div>
  </section>

  <!-- FINANCING CALCULATOR & INQUIRY -->
  <section class="cp-section cp-section--smoke cp-section--compact">
    <div class="cp-container">
      <div class="cp-two-col">
        <div class="cp-card reveal">
          <span class="cp-eyebrow">Simulador Financiero</span>
          <h2 class="cp-card-title">Calculadora de Cuota Estimada</h2>
          <p class="cp-card-sub">Cálculo referencial. Las condiciones definitivas dependen de la entidad financiera.</p>

          <div class="cp-form-grid">
            <div class="cp-field">
              <label class="cp-label" for="calc-price">Precio del vehículo (USD)</label>
              <input type="number" id="calc-price" class="cp-input tabular" value="${v.price}" min="0" step="1000">
            </div>
            <div class="cp-field">
              <div class="cp-slider-head">
                <label class="cp-label" for="calc-down-slider">Inicial (%)</label>
                <span class="cp-slider-readout cp-slider-readout--dark tabular"><strong id="calc-down-pct">20%</strong> · <span id="calc-down-amt">${formatPrice(Math.round(v.price * 0.2))}</span></span>
              </div>
              <input type="range" id="calc-down-slider" class="cp-range cp-range--light" min="10" max="70" step="5" value="20">
            </div>
            <div class="cp-field-row">
              <div class="cp-field">
                <label class="cp-label" for="calc-months">Plazo</label>
                <select id="calc-months" class="cp-input">
                  <option value="24">24 meses</option>
                  <option value="36">36 meses</option>
                  <option value="48" selected>48 meses</option>
                  <option value="60">60 meses</option>
                  <option value="72">72 meses</option>
                </select>
              </div>
              <div class="cp-field">
                <label class="cp-label" for="calc-rate">Tasa anual (%)</label>
                <input type="number" id="calc-rate" class="cp-input tabular" value="12" min="1" max="40" step="0.5">
              </div>
            </div>
          </div>

          <div class="cp-calc-result" aria-live="polite">
            <div>
              <small class="cp-calc-kicker">Cuota mensual estimada</small>
              <p class="cp-calc-monthly tabular" id="calc-monthly">USD $—</p>
            </div>
            <div class="cp-calc-right">
              <small>Capital a financiar</small>
              <strong class="tabular" id="calc-financed">—</strong>
            </div>
          </div>
          <div class="cp-bar-track cp-bar-track--light" aria-hidden="true">
            <div class="cp-bar-seg cp-bar-seg--down" id="calc-bar-down" style="width:20%;"></div>
            <div class="cp-bar-seg cp-bar-seg--principal-light" id="calc-bar-prin" style="width:80%;"></div>
          </div>
        </div>

        ${!isSold ? `
        <div class="cp-card reveal" id="inquiry-form-box">
          <span class="cp-eyebrow">Asesoría Privada</span>
          <h2 id="inquiry-title" class="cp-card-title">Solicitar información o visita</h2>
          <p class="cp-card-sub">Un asesor especializado se pondrá en contacto contigo a la brevedad.</p>
          <form id="inquiry-form" novalidate class="cp-form-grid">
            <input type="hidden" name="vehicle_id" value="${v.id}">
            <input type="hidden" name="lead_type" id="inquiry-type" value="vehicle_inquiry">
            <div class="cp-field">
              <label class="cp-label" for="inq-name">Nombre completo *</label>
              <input type="text" id="inq-name" name="name" class="cp-input" required placeholder="Su nombre" autocomplete="name">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="inq-phone">Teléfono *</label>
              <input type="tel" id="inq-phone" name="phone" class="cp-input" required placeholder="+1 (809) 555-0000" autocomplete="tel">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="inq-email">Correo electrónico</label>
              <input type="email" id="inq-email" name="email" class="cp-input" placeholder="correo@ejemplo.com" autocomplete="email">
            </div>
            <div class="cp-field">
              <label class="cp-label" for="inq-msg">Mensaje</label>
              <textarea id="inq-msg" name="message" class="cp-input cp-textarea" rows="3" placeholder="Horario preferido o consulta específica..."></textarea>
            </div>
            <button type="submit" class="cp-btn-primary" id="inq-submit">Enviar solicitud</button>
            <div id="inq-feedback" class="cp-feedback" role="status" aria-live="polite"></div>
          </form>
        </div>` : `
        <div class="cp-card reveal">
          <span class="cp-eyebrow">Estado de Unidad</span>
          <h2 class="cp-card-title">Unidad Vendida</h2>
          <p class="cp-card-sub">Este vehículo ya fue entregado. Podemos ayudarte a localizar una unidad equivalente bajo pedido o explorar nuestro inventario actual.</p>
          <a href="/contacto" class="cp-btn-secondary" style="margin-top:16px;" data-nav-to="/contacto">Solicitar búsqueda personalizada</a>
        </div>`}
      </div>
    </div>
  </section>

  <!-- RELATED VEHICLES -->
  ${related.length ? `
  <section class="cp-section cp-section--white cp-section--compact inv-page">
    <div class="cp-container">
      <div class="cp-head reveal" style="margin-bottom:28px;">
        <div>
          <span class="cp-eyebrow">Alternativas en Showroom</span>
          <h2 class="cp-subtitle">Unidades Relacionadas</h2>
        </div>
        <a href="/inventario" class="vdp-all-link" data-nav-to="/inventario">Ver todo ${icons.arrowRight(14)}</a>
      </div>
      <div class="inv-catalog-grid" role="list">
        ${related.slice(0, 3).map((rv, i) => catalogCardHTML(rv, i + 1, i)).join('')}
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

function wireDetail(root, vehicle) {
  const mainImg = root.querySelector('#gallery-main-img');
  const galleryMain = root.querySelector('#gallery-main');
  const thumbs = root.querySelectorAll('.vdp-thumb');

  function setImage(idx) {
    if (!images[idx]) return;
    currentImageIdx = idx;
    if (mainImg) {
      mainImg.style.opacity = '0.35';
      mainImg.src = images[idx].image_url;
      mainImg.alt = `Vista ${idx + 1} del ${vehicle.brand} ${vehicle.model}`;
      requestAnimationFrame(() => { mainImg.style.opacity = '1'; });
    }
    thumbs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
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

  let touchX = null;
  let touchY = null;
  galleryMain?.addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  galleryMain?.addEventListener('touchend', (e) => {
    if (touchX === null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - (touchY ?? 0);
    touchX = null;
    touchY = null;
    // Only trigger swipe when horizontal motion clearly dominates (not a vertical scroll)
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.5) {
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
    const price = Math.max(0, Number(document.getElementById('calc-price')?.value || 0));
    const pct = Number(document.getElementById('calc-down-slider')?.value || 20);
    const down = Math.round(price * (pct / 100));
    const months = Number(document.getElementById('calc-months')?.value || 48);
    const rate = Number(document.getElementById('calc-rate')?.value || 12) / 100 / 12;
    const principal = Math.max(0, price - down);
    const monthly = rate > 0
      ? principal * (rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1)
      : (months > 0 ? principal / months : 0);
    const mEl = document.getElementById('calc-monthly');
    const fEl = document.getElementById('calc-financed');
    const pctEl = document.getElementById('calc-down-pct');
    const amtEl = document.getElementById('calc-down-amt');
    const bDown = document.getElementById('calc-bar-down');
    const bPrin = document.getElementById('calc-bar-prin');
    if (mEl) mEl.textContent = `USD $${Math.ceil(monthly).toLocaleString('en-US')}`;
    if (fEl) fEl.textContent = formatPrice(principal);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (amtEl) amtEl.textContent = formatPrice(down);
    if (bDown && bPrin && price > 0) {
      bDown.style.width = `${pct}%`;
      bPrin.style.width = `${100 - pct}%`;
    }
  }
  ['calc-price', 'calc-down-slider', 'calc-months', 'calc-rate'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', calc);
  });
  calc();

  root.querySelector('#btn-vdp-fav')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const added = toggleFavorite(vehicle.id);
    btn.classList.toggle('is-active', added);
    btn.setAttribute('aria-pressed', added ? 'true' : 'false');
    const span = btn.querySelector('span');
    if (span) span.textContent = added ? 'En favoritos' : 'Guardar';
    showToast(added ? 'Guardado en favoritos' : 'Eliminado de favoritos');
  });

  root.querySelector('#btn-vdp-cmp')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const res = toggleCompare(vehicle.id);
    if (res.full) {
      showToast('Puedes comparar hasta 3 vehículos a la vez');
      return;
    }
    btn.classList.toggle('is-active', res.added);
    btn.setAttribute('aria-pressed', res.added ? 'true' : 'false');
    const span = btn.querySelector('span');
    if (span) span.textContent = res.added ? 'En comparador' : 'Comparar';
    showToast(res.added ? 'Añadido al comparador' : 'Quitado del comparador');
  });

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
      feedback.innerHTML = `<p class="cp-msg-err">Complete su nombre y teléfono para continuar.</p>`;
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
      feedback.innerHTML = `<p class="cp-msg-ok">Solicitud registrada correctamente. Un asesor se comunicará pronto.</p>`;
      form.querySelectorAll('input:not([type=hidden]),textarea').forEach(el => { el.value = ''; });
      submitBtn.textContent = 'Solicitud enviada';
    } catch (err) {
      feedback.innerHTML = `<p class="cp-msg-err">${err.message}</p>`;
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
