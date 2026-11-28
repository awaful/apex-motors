/**
 * FINANCIAMIENTO PAGE — Editorial Header, 3-Step Process, Calculator & Application Form
 * Zero emojis anywhere.
 */
import { apiFetch } from '../app.js';
import { icons } from '../icons.js';
import { footerHTML } from './home.js';

export async function renderFinanciamiento() {
  const root = document.getElementById('app-root');

  root.innerHTML = `
<div class="page-shell">
  <header class="collection-hero">
    <div class="collection-hero-inner">
      <div>
        <span class="eyebrow">Servicios Financieros</span>
        <h1 class="display-title">Financiamiento a Medida</h1>
        <p class="section-lead" style="margin-top:16px;">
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
  </header>

  <main class="page-section">
    <!-- 3-STEP VISUAL PROCESS -->
    <div class="process-steps reveal" role="list" aria-label="Proceso de financiamiento">
      <div class="process-step" role="listitem">
        <span class="process-num">01 / SELECCIÓN</span>
        <div style="margin-bottom:14px;color:var(--text-primary);">${icons.compass(20)}</div>
        <h2 style="font-family:var(--font-display);font-size:18px;font-weight:500;margin-bottom:8px;">Elige tu unidad y cuota</h2>
        <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">Simula tu inicial y plazo preferido para proyectar una cuota mensual acorde a tu planificación.</p>
      </div>
      <div class="process-step" role="listitem">
        <span class="process-num">02 / EVALUACIÓN</span>
        <div style="margin-bottom:14px;color:var(--text-primary);">${icons.lock(20)}</div>
        <h2 style="font-family:var(--font-display);font-size:18px;font-weight:500;margin-bottom:8px;">Gestión confidencial</h2>
        <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">Nuestro departamento financiero tramita tu perfil ante entidades aliadas en menos de 24 horas hábiles.</p>
      </div>
      <div class="process-step" role="listitem">
        <span class="process-num">03 / ENTREGA</span>
        <div style="margin-bottom:14px;color:var(--text-primary);">${icons.trendingUp(20)}</div>
        <h2 style="font-family:var(--font-display);font-size:18px;font-weight:500;margin-bottom:8px;">Aprobación y firma</h2>
        <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">Recibe la propuesta definitiva de la entidad financiera y coordina la entrega de tu vehículo.</p>
      </div>
    </div>

    <!-- CALCULATOR & APPLICATION FORM -->
    <div class="two-col-grid" style="align-items:start;">
      <div style="display:grid;gap:24px;">
        <div class="calc-box reveal">
          <span class="eyebrow">Simulador</span>
          <h2 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Calculadora Estimativa</h2>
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
        <h2 style="font-family:var(--font-display);font-size:22px;font-weight:500;margin-bottom:6px;">Enviar Pre-solicitud</h2>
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
  </main>
</div>` + footerHTML();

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
    document.getElementById('fc-monthly').textContent = `USD $${Math.ceil(monthly).toLocaleString('en-US')}`;
    document.getElementById('fc-financed').textContent = `USD $${principal.toLocaleString('en-US')}`;
    document.getElementById('fc-down-pct').textContent = `${pct}% del valor`;
  }
  ['fc-price', 'fc-down', 'fc-months', 'fc-rate'].forEach(id => document.getElementById(id)?.addEventListener('input', calc));
  calc();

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
