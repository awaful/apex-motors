/**
 * NOSOTROS PAGE — Editorial Brand Narrative, Showroom Visual & 6-Pillar Grid
 * Zero emojis anywhere.
 */
import { icons } from '../icons.js';
import { footerHTML } from './home.js';

export async function renderNosotros() {
  const root = document.getElementById('app-root');

  const pillars = [
    { icon: icons.search(20), t: 'Transparencia Documentada', d: 'Historial verificado, kilometraje certificado y trazabilidad completa en cada unidad.' },
    { icon: icons.award(20), t: 'Estándar de Fabricante', d: 'Inspección técnica de 150 puntos antes de incorporar cualquier vehículo al showroom.' },
    { icon: icons.shield(20), t: 'Respaldo Mecánico', d: 'Cobertura de 90 días sobre tren motriz y sistemas principales para total tranquilidad.' },
    { icon: icons.layers(20), t: 'Curaduría Selectiva', d: 'No acumulamos volumen: elegimos configuraciones y versiones con alto valor de reventa.' },
    { icon: icons.zap(20), t: 'Movilidad Eficiente', d: 'Portafolio creciente de motorizaciones híbridas y mild-hybrid de última generación.' },
    { icon: icons.compass(20), t: 'Atención Personalizada', d: 'Citas privadas en showroom o entrega coordinada a domicilio con total discreción.' }
  ];

  root.innerHTML = `
<div class="page-shell">
  <header class="collection-hero">
    <div class="collection-hero-inner">
      <div>
        <span class="eyebrow">Nuestra Filosofía</span>
        <h1 class="display-title">Excelencia Automotriz sin Concesiones</h1>
        <p class="section-lead" style="margin-top:16px;">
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
  </header>

  <main class="page-section">
    <!-- ASYMMETRIC EDITORIAL STORY -->
    <div class="two-col-grid reveal" style="align-items:center;gap:48px;margin-bottom:84px;">
      <div>
        <span class="eyebrow">El Origen</span>
        <h2 class="section-title" style="margin-bottom:20px;">Cada vehículo cuenta una historia de ingeniería.</h2>
        <p style="color:var(--text-secondary);font-size:15.5px;line-height:1.8;margin-bottom:18px;">
          Apex Motors nació con el propósito de transformar la compra de un automóvil premium en una experiencia transparente, serena y libre de fricciones.
        </p>
        <p style="color:var(--text-secondary);font-size:15.5px;line-height:1.8;">
          Nuestro equipo audita cada unidad en taller especializado antes de presentarla en galería, garantizando que el estado estético y mecánico esté a la altura de las expectativas más exigentes.
        </p>
      </div>
      <div style="aspect-ratio:16/10;overflow:hidden;background:var(--bg-gallery);border:1px solid var(--border-subtle);">
        <img src="/assets/vehicles/hero-prado.jpg" alt="Galería Apex Motors" style="width:100%;height:100%;object-fit:cover;">
      </div>
    </div>

    <!-- 6-PILLAR HAIRLINE GRID -->
    <div style="margin-bottom:84px;">
      <div class="section-header reveal" style="margin-bottom:32px;">
        <div>
          <span class="eyebrow">Principios</span>
          <h2 class="section-title">Nuestros Pilares</h2>
        </div>
      </div>
      <div class="pillar-grid reveal" role="list">
        ${pillars.map(p => `
          <div class="pillar-cell" role="listitem">
            <div style="margin-bottom:16px;color:var(--accent-warm);">${p.icon}</div>
            <h3 style="font-family:var(--font-display);font-size:17px;font-weight:500;margin-bottom:8px;">${p.t}</h3>
            <p style="color:var(--text-secondary);font-size:13.5px;line-height:1.65;">${p.d}</p>
          </div>`).join('')}
      </div>
    </div>

    <!-- LEADERSHIP -->
    <div>
      <div class="section-header reveal" style="margin-bottom:32px;">
        <div>
          <span class="eyebrow">Dirección (Demo)</span>
          <h2 class="section-title">Equipo Especialista</h2>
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
  </main>
</div>` + footerHTML();
}
