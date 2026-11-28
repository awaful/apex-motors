/**
 * HalvenMotos-Inspired Cinematic Automotive Hero Carousel
 * - Single progress value `pos` (unbounded, endless loop)
 * - 1400ms cubic-bezier(0.51, 0, 0, 0.98) with 24-iteration bisection + inverse ease
 * - Pointer drag & flick with 90ms velocity trail and zero-jump curve joining
 * - Offscreen studio cutout + 4-layer elliptical contact shadow builder
 * - 12-stop dynamic room gradient interpolated per frame
 * - Responsive tiers (wide, short, tall, cols-3, narrow, roomy, tablet) via ResizeObserver
 */

const DURATION = 1400;
const AUTOPLAY_WAIT = 2000;
const SIDE_SCALE = 740 / 1240; // 0.596774
const SIDE_BLUR = 4.5;

const GRADIENT_ROWS = [0, 70, 120, 200, 248, 300, 380, 450, 530, 610, 700, 810];
const GRADIENT_AMOUNTS = [-0.34, -0.26, -0.20, -0.08, 0, 0.08, 0.21, 0.36, 0.53, 0.66, 0.755, 0.82];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function hexToRgb(hex) {
  const clean = (hex || '#1a2332').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

function mod(n, m) {
  return ((n % m) + m) % m;
}

// cubic-bezier(0.51, 0, 0, 0.98)
function bezierX(t) {
  const mt = 1 - t;
  return 3 * mt * mt * t * 0.51; // P2.x = 0, P3.x = 1 -> + t^3
}
function sampleX(t) {
  const mt = 1 - t;
  return 3 * mt * mt * t * 0.51 + t * t * t;
}
function sampleY(t) {
  const mt = 1 - t;
  return 3 * mt * t * t * 0.98 + t * t * t;
}

function ease(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    if (sampleX(mid) < x) lo = mid;
    else hi = mid;
  }
  return sampleY((lo + hi) * 0.5);
}

function inverseEase(y) {
  if (y <= 0) return 0;
  if (y >= 1) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    if (sampleY(mid) < y) lo = mid;
    else hi = mid;
  }
  return sampleX((lo + hi) * 0.5);
}

/**
 * Edge-aware white-background removal + 4-layer ground shadow composition
 * into a 2048x1024 studio texture canvas.
 */
function buildVehicleTexture(img) {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Step 1: Draw source image to temp canvas and remove connected white studio background
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, 0, 0);

  const imgData = tctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;

  // Flood-fill from corners to find external white background (preserves white paint inside car!)
  const visited = new Uint8Array(sw * sh);
  const stack = new Int32Array(sw * sh);
  let sp = 0;

  const isBgLike = (idx) => {
    const r = d[idx], g = d[idx + 1], b = d[idx + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC > 224 && (maxC - minC) < 22;
  };

  const seeds = [0, sw - 1, (sh - 1) * sw, sh * sw - 1];
  for (const s of seeds) {
    if (!visited[s] && isBgLike(s * 4)) {
      visited[s] = 1;
      stack[sp++] = s;
    }
  }

  while (sp > 0) {
    const p = stack[--sp];
    const px = p % sw;
    const py = (p / sw) | 0;
    d[p * 4 + 3] = 0; // transparent

    const neighbors = [
      px > 0 ? p - 1 : -1,
      px < sw - 1 ? p + 1 : -1,
      py > 0 ? p - sw : -1,
      py < sh - 1 ? p + sw : -1
    ];
    for (const np of neighbors) {
      if (np >= 0 && !visited[np]) {
        const ni = np * 4;
        if (isBgLike(ni)) {
          visited[np] = 1;
          stack[sp++] = np;
        }
      }
    }
  }

  // Soften 1px fringe around transparent pixels
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const p = y * sw + x;
      const i = p * 4;
      if (d[i + 3] === 0) continue;
      if (
        d[(p - 1) * 4 + 3] === 0 ||
        d[(p + 1) * 4 + 3] === 0 ||
        d[(p - sw) * 4 + 3] === 0 ||
        d[(p + sw) * 4 + 3] === 0
      ) {
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (lum > 200) {
          d[i + 3] = Math.round(clamp((255 - lum) / 55, 0, 1) * 200);
        }
      }
    }
  }

  tctx.putImageData(imgData, 0, 0);

  // Find tight bounding box of non-transparent pixels
  let minX = sw, minY = sh, maxX = 0, maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (d[(y * sw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    minX = 0; minY = 0; maxX = sw - 1; maxY = sh - 1;
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  // Step 2: Draw 4 soft elliptical ground shadows (HalvenMotos Section 11)
  const bikeLeft = 134;
  const bikeWidth = 1780;
  const groundY = 960;

  const shadows = [
    { cx: 1024, cy: 954, rx: 1010, ry: 58, a: 0.30 },
    { cx: 1024, cy: 956, rx: 720, ry: 34, a: 0.26 },
    { cx: bikeLeft + 0.185 * bikeWidth, cy: 957, rx: 280, ry: 26, a: 0.82 },
    { cx: bikeLeft + 0.815 * bikeWidth, cy: 957, rx: 280, ry: 26, a: 0.82 }
  ];

  for (const s of shadows) {
    ctx.save();
    ctx.translate(s.cx, s.cy);
    ctx.scale(1, s.ry / s.rx);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s.rx);
    grad.addColorStop(0, `rgba(10, 7, 10, ${s.a})`);
    grad.addColorStop(0.45, `rgba(10, 7, 10, ${(0.55 * s.a).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(10, 7, 10, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, s.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Step 3: Draw cropped vehicle at width 1780 resting on groundY = 960
  const drawH = Math.min(840, (cropH / cropW) * bikeWidth);
  const drawW = (drawH / cropH) * cropW;
  const drawX = (W - drawW) / 2;
  const drawY = groundY - drawH;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tmp, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);

  return canvas;
}

export function initHeroCarousel(rootEl, vehicles, { onSelectVehicle } = {}) {
  if (!rootEl || !vehicles.length) return () => {};

  const slides = vehicles.slice(0, 6);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const dotsGrid = rootEl.querySelector('.hero-dots-grid');
  const wordEl = rootEl.querySelector('.hero-word');
  const canvas = rootEl.querySelector('.hero-canvas');
  const dragSurface = rootEl.querySelector('.hero-drag-surface');
  const prevBtn = rootEl.querySelector('.hero-arrow.prev');
  const nextBtn = rootEl.querySelector('.hero-arrow.next');
  const dotsWrap = rootEl.querySelector('.hero-dots');
  const panelEl = rootEl.querySelector('.hero-panel');
  const liveEl = rootEl.querySelector('.hero-live');

  // Panel fields
  const titleEl = panelEl.querySelector('.hero-panel-title');
  const subEl = panelEl.querySelector('.hero-panel-subtitle');
  const ctaEl = panelEl.querySelector('.hero-panel-cta');
  const specEls = {
    price: panelEl.querySelector('[data-spec="price"]'),
    mileage: panelEl.querySelector('[data-spec="mileage"]'),
    transmission: panelEl.querySelector('[data-spec="transmission"]'),
    fuel: panelEl.querySelector('[data-spec="fuel"]'),
    engine: panelEl.querySelector('[data-spec="engine"]'),
    drivetrain: panelEl.querySelector('[data-spec="drivetrain"]')
  };

  // Build pagination dots
  dotsWrap.innerHTML = slides.map((_, idx) =>
    `<button type="button" class="hero-dot${idx === 0 ? ' active' : ''}" aria-label="Vehículo ${idx + 1}"></button>`
  ).join('');
  const dotBtns = Array.from(dotsWrap.querySelectorAll('.hero-dot'));

  const ctx = canvas.getContext('2d');
  const textures = new Array(slides.length).fill(null);

  let pos = 0;
  let anim = null; // { from, to, start }
  let queuedDelta = 0;
  let autoplayTimer = null;
  let rafId = null;
  let lastReportedIdx = -1;
  let dragState = null;

  // Layout geometry state
  let geo = {
    W: 1440,
    H: 810,
    dpr: 1,
    tier: 'wide',
    wordLeft: 22.5,
    wordTop: 159,
    wordW: 1357,
    wordH: 198.5,
    bikeCX: 710,
    bikeCY: 427,
    bikeW: 762,
    groundY: 628,
    step: 776
  };

  function computeLayout() {
    const W = rootEl.clientWidth || window.innerWidth;
    const H = rootEl.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let tier = 'wide';
    if (W / H < 1.2) tier = 'tall';
    else if (H <= 500 || W < 900) tier = 'short';

    rootEl.classList.remove('tier-wide', 'tier-short', 'tier-tall', 'cols-3', 'narrow', 'roomy', 'tablet');
    rootEl.classList.add(`tier-${tier}`);

    if ((tier === 'tall' && W >= 560) || (tier === 'short' && W < 840)) rootEl.classList.add('cols-3');
    if (tier === 'tall' && W < 360) rootEl.classList.add('narrow');
    if (tier === 'tall' && W < 560 && H >= 720) rootEl.classList.add('roomy');
    if (tier === 'tall' && W >= 580 && H >= 900) rootEl.classList.add('tablet');

    const u = tier === 'wide' ? Math.min(W / 1440, H / 810) : 1;
    rootEl.style.setProperty('--u', `${u}px`);

    const panelRect = panelEl.getBoundingClientRect();
    const rootRect = rootEl.getBoundingClientRect();
    const panelTop = panelRect.height ? (panelRect.top - rootRect.top) : (H - 140);

    let wordLeft, wordTop, wordW, wordH, bikeCX, bikeCY, bikeW, groundY, step;
    let prevX, nextX, arrowY, arrowD;

    if (tier === 'wide') {
      const ox = W / 2 - 720 * u;
      let oy = (H - 810 * u) * 0.5;
      const room = panelTop - 12 - (oy + 628 * u);
      if (room < 0) oy += room;

      wordLeft = ox + 22.5 * u;
      wordTop = oy + 159 * u;
      wordW = 1357 * u;
      wordH = 198.5 * u;
      bikeCX = ox + 710 * u;
      bikeCY = oy + 427 * u;
      bikeW = 762 * u;
      groundY = oy + 628 * u;
      step = 776 * u;
      prevX = ox + 229 * u;
      nextX = ox + 1197.5 * u;
      arrowY = oy + 433 * u;
      arrowD = Math.max(30, 38 * u);
    } else if (tier === 'short') {
      const navBottom = 68;
      const band = panelTop - navBottom;
      const su = Math.min(W / 1440, (band - 10) / 478);
      const ox = W / 2 - 720 * su;
      const oy = navBottom + (band - 478 * su) / 2 - 150 * su;

      wordLeft = ox + 22.5 * su;
      wordTop = oy + 159 * su;
      wordW = 1357 * su;
      wordH = 198.5 * su;
      bikeCX = ox + 710 * su;
      bikeCY = oy + 427 * su;
      bikeW = 762 * su;
      groundY = oy + 628 * su;
      step = 776 * su;
      prevX = Math.max(28, ox + 229 * su);
      nextX = Math.min(W - 28, ox + 1197.5 * su);
      arrowY = oy + 433 * su;
      arrowD = Math.max(28, 36 * su);
    } else {
      const isTablet = rootEl.classList.contains('tablet');
      const navBottom = isTablet ? 92 : 76;
      const band = panelTop - navBottom;
      const wordK = (W - 20) / 1357;
      const rawBikeW = 0.92 * W;
      const overlap = 0.34 * 198.5 * wordK;
      const bikeH = 0.527 * rawBikeW;
      arrowD = isTablet ? 52 : H >= 720 ? 44 : 38;
      const gap = 14 + arrowD;
      const k = Math.min(1, Math.max(0.45, (band - 16 - gap) / (overlap + bikeH)));
      const top = navBottom + (band - (overlap + bikeH) * k - gap) / 2;

      wordW = 1357 * wordK * k;
      wordH = 198.5 * wordK * k;
      wordLeft = (W - wordW) / 2;
      wordTop = top;
      bikeW = rawBikeW * k;
      bikeCX = W / 2;
      bikeCY = top + overlap * k + (bikeH * k) / 2;
      groundY = top + (overlap + bikeH) * k;
      step = W / 2 - 0.022 * W + (bikeW * SIDE_SCALE) / 2;
      prevX = W / 2 - 0.85 * arrowD;
      nextX = W / 2 + 0.85 * arrowD;
      arrowY = groundY + 12 + arrowD / 2;
    }

    // Position word
    wordEl.style.left = `${wordLeft}px`;
    wordEl.style.top = `${wordTop}px`;
    wordEl.style.width = `${wordW}px`;
    wordEl.style.height = `${wordH}px`;

    // Position arrows
    prevBtn.style.left = `${prevX}px`;
    prevBtn.style.top = `${arrowY}px`;
    prevBtn.style.width = `${arrowD}px`;
    prevBtn.style.height = `${arrowD}px`;

    nextBtn.style.left = `${nextX}px`;
    nextBtn.style.top = `${arrowY}px`;
    nextBtn.style.width = `${arrowD}px`;
    nextBtn.style.height = `${arrowD}px`;

    // Position dots just above panel
    dotsWrap.style.bottom = `${Math.max(12, H - panelTop + 10)}px`;

    // Dot grid
    const s = bikeW / 762;
    const tileW = Math.max(22, 45.4 * s);
    const tileH = Math.max(20, 41 * s);
    dotsGrid.style.height = `${wordTop + 0.75 * wordH}px`;
    dotsGrid.style.backgroundImage = 'radial-gradient(circle, rgba(255,255,255,0.28) 0, rgba(255,255,255,0.28) 1.15px, transparent 1.75px)';
    dotsGrid.style.backgroundSize = `${tileW}px ${tileH}px`;
    dotsGrid.style.backgroundPosition = `${((W / 2 - tileW / 2) % tileW + tileW) % tileW}px ${31 * s - tileH / 2}px`;

    // Canvas backing store
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    // Mark row-first spec items for mobile/tablet dividers
    const specItems = Array.from(panelEl.querySelectorAll('.hero-spec-item'));
    const cols = tier === 'wide' ? 6 : tier === 'short' ? (rootEl.classList.contains('cols-3') ? 3 : 6) : (rootEl.classList.contains('cols-3') ? 3 : 2);
    specItems.forEach((el, i) => el.classList.toggle('row-first', i % cols === 0));

    geo = { W, H, dpr, tier, wordLeft, wordTop, wordW, wordH, bikeCX, bikeCY, bikeW, groundY, step };
    renderFrame();
  }

  function updateBackground() {
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const c0 = hexToRgb(slides[mod(i0, slides.length)].hero_color);
    const c1 = hexToRgb(slides[mod(i0 + 1, slides.length)].hero_color);
    const base = mixRgb(c0, c1, frac);

    const stops = GRADIENT_ROWS.map((row, idx) => {
      const amt = GRADIENT_AMOUNTS[idx];
      let r, g, b;
      if (amt < 0) {
        const k = 1 + amt;
        r = Math.round(base[0] * k);
        g = Math.round(base[1] * k);
        b = Math.round(base[2] * k);
      } else {
        r = Math.round(base[0] + (255 - base[0]) * amt);
        g = Math.round(base[1] + (255 - base[1]) * amt);
        b = Math.round(base[2] + (255 - base[2]) * amt);
      }
      // Piecewise-linear row -> screen pixel mapping
      let px;
      if (row <= 159) {
        px = (row / 159) * geo.wordTop;
      } else if (row <= 628) {
        px = geo.wordTop + ((row - 159) / (628 - 159)) * (geo.groundY - geo.wordTop);
      } else {
        px = geo.groundY + ((row - 628) / (810 - 628)) * (geo.H - geo.groundY);
      }
      px = clamp(px, 0, geo.H);
      return `rgb(${r},${g},${b}) ${px.toFixed(1)}px`;
    });

    rootEl.style.background = `linear-gradient(180deg, ${stops.join(', ')})`;
  }

  function updatePanelInfo(idx) {
    const v = slides[idx];
    if (!v) return;
    titleEl.textContent = `${v.brand} ${v.model}`;
    subEl.textContent = `${v.year} · ${v.version || v.body_type}`;
    ctaEl.href = `/inventario/${v.slug}`;
    ctaEl.onclick = (e) => {
      if (onSelectVehicle) {
        e.preventDefault();
        onSelectVehicle(v.slug);
      }
    };

    specEls.price.textContent = `USD $${Number(v.price).toLocaleString('en-US')}`;
    specEls.mileage.textContent = `${Number(v.mileage).toLocaleString('en-US')} km`;
    specEls.transmission.textContent = v.transmission;
    specEls.fuel.textContent = v.fuel_type;
    specEls.engine.textContent = v.engine || 'Twin-Turbo';
    specEls.drivetrain.textContent = v.drivetrain || 'AWD';

    dotBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
  }

  function renderFrame() {
    updateBackground();

    const activeIdx = mod(Math.round(pos), slides.length);
    if (activeIdx !== lastReportedIdx) {
      lastReportedIdx = activeIdx;
      updatePanelInfo(activeIdx);
    }

    const { W, H, dpr, bikeCX, bikeCY, bikeW, step } = geo;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const centerIdx = Math.round(pos);
    const reach = Math.ceil((W / 2 + 0.4 * bikeW) / step) + 1;
    const items = [];

    for (let i = centerIdx - reach; i <= centerIdx + reach; i++) {
      const o = i - pos;
      const t = Math.min(1, Math.abs(o));
      const s = 1 + (SIDE_SCALE - 1) * t;
      const cx = bikeCX + o * step;
      const q = (bikeW * s) / 1780;
      const left = cx - 1024 * q;
      const top = bikeCY - 490.5 * q;
      const qw = 2048 * q;
      const qh = 1024 * q;

      if (left + qw < -20 || left > W + 20) continue;
      items.push({
        slideIdx: mod(i, slides.length),
        dist: Math.abs(o),
        left,
        top,
        qw,
        qh,
        sigma: SIDE_BLUR * (bikeW / 762) * t
      });
    }

    // Farthest first so center vehicle is on top
    items.sort((a, b) => b.dist - a.dist);

    for (const item of items) {
      const tex = textures[item.slideIdx];
      if (!tex) continue;
      ctx.save();
      if (item.sigma > 0.15) {
        ctx.filter = `blur(${item.sigma.toFixed(2)}px)`;
      } else {
        ctx.filter = 'none';
      }
      ctx.drawImage(tex, item.left, item.top, item.qw, item.qh);
      ctx.restore();
    }
  }

  function tick(now) {
    if (!anim) {
      rafId = null;
      return;
    }
    const x = clamp((now - anim.start) / DURATION, 0, 1);
    pos = anim.from + (anim.to - anim.from) * ease(x);
    renderFrame();

    if (x >= 1) {
      pos = anim.to;
      anim = null;
      rafId = null;
      renderFrame();

      if (queuedDelta !== 0) {
        const d = queuedDelta;
        queuedDelta = 0;
        goStep(d, true);
      } else {
        scheduleAutoplay();
      }
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function startAnim(from, to, start) {
    if (reducedMotion.matches) {
      pos = to;
      anim = null;
      renderFrame();
      return;
    }
    anim = { from, to, start };
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function goStep(delta, userInitiated = false) {
    clearAutoplay();
    if (dragState?.active) return;

    if (anim) {
      queuedDelta = delta;
      return;
    }
    const target = Math.round(pos) + delta;
    if (userInitiated && liveEl) {
      const v = slides[mod(target, slides.length)];
      liveEl.textContent = `${v.year} ${v.brand} ${v.model}`;
    }
    startAnim(pos, target, performance.now());
  }

  function clearAutoplay() {
    if (autoplayTimer) {
      clearTimeout(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function scheduleAutoplay(delay = AUTOPLAY_WAIT) {
    clearAutoplay();
    if (reducedMotion.matches || document.hidden || dragState || anim) return;
    const active = document.activeElement;
    if (active && rootEl.contains(active) && active.matches(':focus-visible')) return;

    autoplayTimer = setTimeout(() => {
      goStep(1, false);
    }, delay);
  }

  // Pointer drag & flick
  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (dragState) return;
    clearAutoplay();

    const interruptedDest = anim ? anim.to : null;
    if (anim) {
      anim = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
    queuedDelta = 0;

    dragSurface.setPointerCapture(e.pointerId);
    dragState = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: pos,
      active: false,
      interruptedDest,
      trail: [{ x: e.clientX, t: performance.now() }]
    };
  }

  function onPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    const now = performance.now();

    if (!dragState.active) {
      if (Math.hypot(dx, dy) < 5) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        dragState = null;
        return;
      }
      dragState.active = true;
      dragSurface.classList.add('dragging');
    }

    pos = dragState.startPos - dx / geo.step;
    dragState.trail.push({ x: e.clientX, t: now });
    const cutoff = now - 90;
    while (dragState.trail.length > 2 && dragState.trail[0].t < cutoff) {
      dragState.trail.shift();
    }
    renderFrame();
  }

  function onPointerRelease(e, cancelled = false) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const st = dragState;
    dragState = null;
    dragSurface.classList.remove('dragging');

    if (!st.active) {
      if (st.interruptedDest !== null) {
        startAnim(pos, st.interruptedDest, performance.now());
      } else {
        scheduleAutoplay();
      }
      return;
    }

    const now = performance.now();
    const last = st.trail[st.trail.length - 1];
    let speed = 0;
    if (!cancelled && last && (now - last.t) < 90) {
      const first = st.trail[0];
      const dt = last.t - first.t;
      if (dt > 0) speed = (last.x - first.x) / dt;
    }

    let target = Math.round(pos);
    if (Math.abs(speed) > 0.45) {
      target = speed < 0 ? Math.ceil(pos) : Math.floor(pos);
    }

    if (liveEl) {
      const v = slides[mod(target, slides.length)];
      liveEl.textContent = `${v.year} ${v.brand} ${v.model}`;
    }

    if (reducedMotion.matches) {
      pos = target;
      renderFrame();
      return;
    }

    const remaining = clamp(Math.abs(target - pos), 0, 1);
    if (remaining < 0.001) {
      pos = target;
      renderFrame();
      scheduleAutoplay();
      return;
    }
    const dir = Math.sign(target - pos) || 1;
    const startTime = now - inverseEase(1 - remaining) * DURATION;
    startAnim(target - dir, target, startTime);
  }

  const onPrev = () => goStep(-1, true);
  const onNext = () => goStep(1, true);
  const onVisibility = () => {
    if (document.hidden) clearAutoplay();
    else scheduleAutoplay();
  };
  const onFocusIn = () => scheduleAutoplay();
  const onFocusOut = () => setTimeout(() => scheduleAutoplay(), 0);

  prevBtn.addEventListener('click', onPrev);
  nextBtn.addEventListener('click', onNext);
  dotBtns.forEach((b, idx) => b.addEventListener('click', () => {
    const cur = mod(Math.round(pos), slides.length);
    const diff = idx - cur;
    if (diff !== 0) goStep(diff, true);
  }));

  dragSurface.addEventListener('pointerdown', onPointerDown);
  dragSurface.addEventListener('pointermove', onPointerMove);
  dragSurface.addEventListener('pointerup', (e) => onPointerRelease(e, false));
  dragSurface.addEventListener('pointercancel', (e) => onPointerRelease(e, true));
  dragSurface.addEventListener('lostpointercapture', (e) => onPointerRelease(e, true));
  document.addEventListener('visibilitychange', onVisibility);
  rootEl.addEventListener('focusin', onFocusIn);
  rootEl.addEventListener('focusout', onFocusOut);

  const ro = new ResizeObserver(() => computeLayout());
  ro.observe(rootEl);

  // Load images and build studio textures
  let loadedCount = 0;
  let revealed = false;

  function revealHero() {
    if (revealed) return;
    revealed = true;
    rootEl.classList.remove('pending');
    if (!reducedMotion.matches) {
      const seq = [
        [wordEl, 0],
        [canvas, 60],
        [prevBtn, 150],
        [nextBtn, 150],
        [dotsWrap, 150],
        [panelEl, 150]
      ];
      for (const [el, delay] of seq) {
        if (!el || !el.animate) continue;
        el.animate(
          [
            { opacity: 0, translate: '0 16px' },
            { opacity: 1, translate: '0 0' }
          ],
          { duration: 850, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
        );
      }
    }
    scheduleAutoplay(1000 + AUTOPLAY_WAIT);
  }

  slides.forEach((v, idx) => {
    const primaryUrl = v.images?.[0]?.image_url || '/assets/vehicles/hero-macan.jpg';
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      textures[idx] = buildVehicleTexture(img);
      loadedCount++;
      renderFrame();
      if (loadedCount === 1) revealHero();
    };
    img.onerror = () => {
      loadedCount++;
      if (loadedCount === slides.length) revealHero();
    };
    img.src = primaryUrl;
  });

  setTimeout(revealHero, 2500);
  computeLayout();
  updatePanelInfo(0);

  return () => {
    clearAutoplay();
    if (rafId) cancelAnimationFrame(rafId);
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
