/**
 * Apex Motors — SPA Router + Application Shell
 */

import { renderHome } from './pages/home.js';
import { renderInventario } from './pages/inventario.js';
import { renderVehicleDetail } from './pages/vehicleDetail.js';
import { renderFinanciamiento } from './pages/financiamiento.js';
import { renderNosotros } from './pages/nosotros.js';
import { renderContacto } from './pages/contacto.js';
import { renderAdmin } from './pages/admin.js';

// ── Global state ─────────────────────────────────────────────────────────────
let siteSettings = {
  dealer_name: 'Apex Motors',
  whatsapp_number: '18095550190',
  phone: '+1 (809) 555-0190',
  address: 'Av. Abraham Lincoln 452, Santo Domingo',
  email: 'concierge@apexmotors.example',
  social_links: { instagram: '#', facebook: '#', youtube: '#' },
  business_hours: { weekdays: '9:00 AM - 7:00 PM', saturday: '9:00 AM - 5:00 PM', sunday: 'Cita previa' }
};

export function getSettings() { return siteSettings; }

export function whatsappLink(msg) {
  return `https://wa.me/${siteSettings.whatsapp_number}?text=${encodeURIComponent(msg)}`;
}

export function formatPrice(n) {
  return `USD $${Number(n).toLocaleString('en-US')}`;
}

export function formatMileage(n) {
  return `${Number(n).toLocaleString('en-US')} km`;
}

export function getStatusLabel(s) {
  return { available: 'Disponible', reserved: 'Reservado', sold: 'Vendido' }[s] || s;
}

export function getStatusClass(s) {
  return { available: 'status-available', reserved: 'status-reserved', sold: 'status-sold' }[s] || '';
}

// ── API helpers ───────────────────────────────────────────────────────────────
export async function apiFetch(path, opts = {}) {
  const token = sessionStorage.getItem('apex_token');
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export function showToast(msg, duration = 3500) {
  const t = document.getElementById('global-toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

// ── Scroll reveal ─────────────────────────────────────────────────────────────
let revealObserver = null;
export function initReveal() {
  if (revealObserver) revealObserver.disconnect();
  if (!window.IntersectionObserver) return;
  revealObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    }
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

// ── Navbar ────────────────────────────────────────────────────────────────────
function initNav() {
  const nav = document.getElementById('site-nav');
  const toggle = document.getElementById('nav-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const drawerClose = document.getElementById('drawer-close');

  window.addEventListener('scroll', () => {
    nav?.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });

  toggle?.addEventListener('click', () => {
    const open = drawer.hidden;
    drawer.hidden = !open;
    drawer.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  });

  drawerClose?.addEventListener('click', closeDrawer);
  drawer?.addEventListener('click', (e) => { if (e.target === drawer) closeDrawer(); });

  function closeDrawer() {
    drawer.classList.remove('open');
    setTimeout(() => { drawer.hidden = true; }, 350);
    toggle?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  // Update WhatsApp links
  function updateWALinks() {
    const msg = `Hola, estoy interesado en conocer su inventario de vehículos. ¿Podrían ayudarme?`;
    const link = whatsappLink(msg);
    document.getElementById('nav-whatsapp')?.setAttribute('href', link);
    document.getElementById('drawer-whatsapp')?.setAttribute('href', link);
  }
  updateWALinks();

  // Drawer links
  drawer?.querySelectorAll('[data-route]').forEach(a => {
    a.addEventListener('click', () => closeDrawer());
  });
}

// ── Lightbox ──────────────────────────────────────────────────────────────────
export function openLightbox(src, alt = '') {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-img');
  if (!lb || !img) return;
  img.src = src;
  img.alt = alt;
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function initLightbox() {
  const lb = document.getElementById('lightbox');
  document.getElementById('lightbox-close')?.addEventListener('click', () => {
    lb?.classList.remove('open');
    document.body.style.overflow = '';
  });
  lb?.addEventListener('click', (e) => {
    if (e.target === lb) {
      lb.classList.remove('open');
      document.body.style.overflow = '';
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      lb?.classList.remove('open');
      document.body.style.overflow = '';
    }
  });
}

// ── SPA Router ────────────────────────────────────────────────────────────────
let currentCleanup = null;
const appRoot = document.getElementById('app-root');

const ROUTES = [
  { pattern: /^\/admin(\/.*)?$/, render: renderAdmin },
  { pattern: /^\/inventario\/([^/]+)$/, render: (m) => renderVehicleDetail(m[1]) },
  { pattern: /^\/inventario\/?$/, render: () => renderInventario() },
  { pattern: /^\/financiamiento\/?$/, render: () => renderFinanciamiento() },
  { pattern: /^\/nosotros\/?$/, render: () => renderNosotros() },
  { pattern: /^\/contacto\/?$/, render: () => renderContacto() },
  { pattern: /^\/$/, render: () => renderHome() },
];

async function navigate(path, pushState = true) {
  if (pushState) window.history.pushState({}, '', path);

  // Update active nav link
  document.querySelectorAll('.nav-link, .mobile-drawer-links a').forEach(a => {
    const route = a.dataset.route;
    a.classList.toggle('active', route && (path === route || (route !== '/' && path.startsWith(route))));
  });

  // Nav solid on non-home
  document.getElementById('site-nav')?.classList.toggle('solid', path !== '/');

  // Show loading
  appRoot.innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;

  if (currentCleanup) { currentCleanup(); currentCleanup = null; }

  for (const { pattern, render } of ROUTES) {
    const m = path.match(pattern);
    if (m) {
      const cleanup = await render(m);
      currentCleanup = cleanup || null;
      window.scrollTo({ top: 0, behavior: 'instant' });
      initReveal();
      return;
    }
  }

  // 404
  appRoot.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:70vh;gap:20px;text-align:center;padding:24px;">
      <div style="font-size:72px;font-weight:700;opacity:.12">404</div>
      <h1 style="font-size:24px;font-weight:600;">Página no encontrada</h1>
      <p style="color:var(--text-secondary);">La página que buscas no existe o fue movida.</p>
      <a href="/" class="btn-primary" style="margin-top:8px;text-decoration:none;" data-link>Volver al inicio</a>
    </div>`;
  appRoot.querySelector('[data-link]')?.addEventListener('click', (e) => {
    e.preventDefault(); navigate('/');
  });
}

// Intercept all in-app links
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('http') || href.startsWith('//') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('https://wa.me') || href === '#' || a.target === '_blank') return;
  e.preventDefault();
  navigate(href);
});

window.addEventListener('popstate', () => navigate(location.pathname, false));

// ── Boot ──────────────────────────────────────────────────────────────────────
async function boot() {
  initNav();
  initLightbox();
  try {
    const cfg = await apiFetch('/api/config');
    if (cfg.settings) siteSettings = { ...siteSettings, ...cfg.settings };
  } catch {}
  navigate(location.pathname, false);
}

boot();
