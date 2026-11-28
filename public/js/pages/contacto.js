/**
 * CONTACTO PAGE — Clean Directory, Embedded Map & Inquiry Form
 * Zero emojis anywhere.
 */
import { apiFetch, getSettings } from '../app.js';
import { icons } from '../icons.js';
import { footerHTML } from './home.js';

export async function renderContacto() {
  const root = document.getElementById('app-root');
  const s = getSettings();
  const waHref = `https://wa.me/${s.whatsapp_number}?text=${encodeURIComponent('Hola, me gustaría recibir información sobre sus vehículos disponibles.')}`;

  root.innerHTML = `
<div class="page-shell">
  <header class="collection-hero">
    <div class="collection-hero-inner">
      <div>
        <span class="eyebrow">Atención Directa</span>
        <h1 class="display-title">Visítanos o Escríbenos</h1>
        <p class="section-lead" style="margin-top:16px;">
          Coordinamos visitas privadas en nuestro showroom y asesoría remota inmediata.
        </p>
      </div>
    </div>
  </header>

  <main class="page-section">
    <div class="two-col-grid" style="align-items:start;">
      <div style="display:grid;gap:24px;">
        <div class="panel-box reveal">
          <span class="eyebrow">Showroom</span>
          <h2 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:22px;">Información de Contacto</h2>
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
            <h3 style="font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;">Ubicación</h3>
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
        <h2 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Envíanos una Consulta</h2>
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
  </main>
</div>` + footerHTML();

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
