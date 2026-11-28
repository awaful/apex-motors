const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load .env if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const DB_PATH = path.join(__dirname, 'data', 'db.json');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@apexmotors.example';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ApexAdmin!2026';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function readDB() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDB(db) {
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const list = {};
  const rc = req.headers.cookie;
  if (!rc) return list;
  rc.split(';').forEach(cookie => {
    const parts = cookie.split('=');
    const key = parts.shift().trim();
    const val = decodeURIComponent(parts.join('='));
    list[key] = val;
  });
  return list;
}

function getAdminSession(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const t = verifyToken(authHeader.slice(7));
    if (t && t.role === 'admin') return t;
  }
  const cookies = parseCookies(req);
  if (cookies.apex_session) {
    const t = verifyToken(cookies.apex_session);
    if (t && t.role === 'admin') return t;
  }
  return null;
}

function readJsonBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJSON(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(body);
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function enrichVehicle(v, db) {
  const images = (db.vehicle_images || [])
    .filter(img => img.vehicle_id === v.id)
    .sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.display_order - b.display_order);
  return { ...v, images };
}

function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  if (pathname === '/api/health' && method === 'GET') {
    return sendJSON(res, 200, { ok: true, timestamp: new Date().toISOString() });
  }

  if (pathname === '/api/config' && method === 'GET') {
    const db = readDB();
    return sendJSON(res, 200, {
      settings: db.site_settings,
      supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      supabaseUrl: process.env.SUPABASE_URL || '',
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
    });
  }

  if (pathname === '/api/settings' && method === 'GET') {
    const db = readDB();
    return sendJSON(res, 200, db.site_settings);
  }

  if (pathname === '/api/settings' && method === 'PUT') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    return readJsonBody(req).then(body => {
      const db = readDB();
      db.site_settings = { ...db.site_settings, ...body, id: 1, updated_at: new Date().toISOString() };
      writeDB(db);
      return sendJSON(res, 200, db.site_settings);
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  // AUTH
  if (pathname === '/api/auth/login' && method === 'POST') {
    return readJsonBody(req).then(body => {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (email === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
        const token = signToken({ email, role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 12 });
        return sendJSON(res, 200, { ok: true, email, token }, {
          'Set-Cookie': `apex_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=43200`
        });
      }
      return sendJSON(res, 401, { error: 'Credenciales inválidas' });
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    return sendJSON(res, 200, { ok: true }, {
      'Set-Cookie': 'apex_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0'
    });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const session = getAdminSession(req);
    if (!session) return sendJSON(res, 401, { authenticated: false });
    return sendJSON(res, 200, { authenticated: true, email: session.email, role: session.role });
  }

  // VEHICLES LIST
  if (pathname === '/api/vehicles' && method === 'GET') {
    const db = readDB();
    const p = urlObj.searchParams;
    let items = db.vehicles.map(v => enrichVehicle(v, db));

    const q = (p.get('q') || '').trim().toLowerCase();
    if (q) {
      items = items.filter(v =>
        `${v.brand} ${v.model} ${v.version} ${v.year} ${v.body_type} ${v.exterior_color}`.toLowerCase().includes(q)
      );
    }
    const eqFields = ['brand', 'model', 'transmission', 'fuel_type', 'body_type', 'drivetrain', 'status'];
    for (const f of eqFields) {
      const val = p.get(f);
      if (val && val !== 'all') {
        items = items.filter(v => String(v[f]).toLowerCase() === val.toLowerCase());
      }
    }
    const yearMin = Number(p.get('yearMin') || 0);
    const yearMax = Number(p.get('yearMax') || 0);
    const priceMin = Number(p.get('priceMin') || 0);
    const priceMax = Number(p.get('priceMax') || 0);
    const mileageMax = Number(p.get('mileageMax') || 0);

    if (yearMin) items = items.filter(v => v.year >= yearMin);
    if (yearMax) items = items.filter(v => v.year <= yearMax);
    if (priceMin) items = items.filter(v => v.price >= priceMin);
    if (priceMax) items = items.filter(v => v.price <= priceMax);
    if (mileageMax) items = items.filter(v => v.mileage <= mileageMax);
    if (p.get('featured') === 'true') items = items.filter(v => v.featured);

    const sort = p.get('sort') || 'newest';
    if (sort === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'mileage_asc') items.sort((a, b) => a.mileage - b.mileage);
    else if (sort === 'year_desc') items.sort((a, b) => b.year - a.year || b.price - a.price);
    else items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return sendJSON(res, 200, { vehicles: items, total: items.length });
  }

  // VEHICLE DETAIL BY SLUG OR ID
  if (pathname.startsWith('/api/vehicles/') && method === 'GET') {
    const key = decodeURIComponent(pathname.slice('/api/vehicles/'.length));
    const db = readDB();
    const found = db.vehicles.find(v => v.slug === key || v.id === key);
    if (!found) return sendJSON(res, 404, { error: 'Vehículo no encontrado' });

    const vehicle = enrichVehicle(found, db);
    const related = db.vehicles
      .filter(v => v.id !== found.id && v.status !== 'sold')
      .map(v => ({
        v,
        score: (v.brand === found.brand ? 3 : 0) + (v.body_type === found.body_type ? 2 : 0) +
          (Math.abs(v.price - found.price) <= found.price * 0.25 ? 1 : 0)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(x => enrichVehicle(x.v, db));

    return sendJSON(res, 200, { vehicle, related });
  }

  // CREATE VEHICLE (ADMIN)
  if (pathname === '/api/vehicles' && method === 'POST') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    return readJsonBody(req).then(body => {
      if (!body.brand || !body.model || !body.year || body.price == null) {
        return sendJSON(res, 400, { error: 'Marca, modelo, año y precio son obligatorios.' });
      }
      const db = readDB();
      const id = crypto.randomUUID();
      let baseSlug = slugify(`${body.brand}-${body.model}-${body.year}`);
      let slug = baseSlug;
      let counter = 2;
      while (db.vehicles.some(v => v.slug === slug)) {
        slug = `${baseSlug}-${counter++}`;
      }
      const now = new Date().toISOString();
      const newVehicle = {
        id,
        slug,
        brand: String(body.brand).trim(),
        model: String(body.model).trim(),
        version: String(body.version || '').trim(),
        year: Number(body.year),
        price: Number(body.price),
        mileage: Number(body.mileage || 0),
        transmission: String(body.transmission || 'Automática').trim(),
        fuel_type: String(body.fuel_type || 'Gasolina').trim(),
        body_type: String(body.body_type || 'SUV').trim(),
        engine: String(body.engine || '').trim(),
        drivetrain: String(body.drivetrain || 'AWD').trim(),
        exterior_color: String(body.exterior_color || '').trim(),
        interior_color: String(body.interior_color || '').trim(),
        vin: String(body.vin || '').trim(),
        description: String(body.description || '').trim(),
        status: ['available', 'reserved', 'sold'].includes(body.status) ? body.status : 'available',
        featured: Boolean(body.featured),
        hero_color: String(body.hero_color || '#1c2536'),
        created_at: now,
        updated_at: now
      };
      db.vehicles.unshift(newVehicle);

      const imgs = Array.isArray(body.images) ? body.images : [];
      imgs.forEach((img, idx) => {
        const url = typeof img === 'string' ? img : img.image_url;
        if (!url) return;
        db.vehicle_images.push({
          id: crypto.randomUUID(),
          vehicle_id: id,
          image_url: url,
          is_primary: typeof img === 'object' ? Boolean(img.is_primary) : idx === 0,
          display_order: idx
        });
      });

      writeDB(db);
      return sendJSON(res, 201, enrichVehicle(newVehicle, db));
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  // UPDATE VEHICLE (ADMIN)
  if (pathname.startsWith('/api/vehicles/') && method === 'PUT') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    const id = decodeURIComponent(pathname.slice('/api/vehicles/'.length));
    return readJsonBody(req).then(body => {
      const db = readDB();
      const idx = db.vehicles.findIndex(v => v.id === id || v.slug === id);
      if (idx === -1) return sendJSON(res, 404, { error: 'Vehículo no encontrado' });

      const current = db.vehicles[idx];
      const updated = {
        ...current,
        brand: body.brand !== undefined ? String(body.brand).trim() : current.brand,
        model: body.model !== undefined ? String(body.model).trim() : current.model,
        version: body.version !== undefined ? String(body.version).trim() : current.version,
        year: body.year !== undefined ? Number(body.year) : current.year,
        price: body.price !== undefined ? Number(body.price) : current.price,
        mileage: body.mileage !== undefined ? Number(body.mileage) : current.mileage,
        transmission: body.transmission !== undefined ? String(body.transmission).trim() : current.transmission,
        fuel_type: body.fuel_type !== undefined ? String(body.fuel_type).trim() : current.fuel_type,
        body_type: body.body_type !== undefined ? String(body.body_type).trim() : current.body_type,
        engine: body.engine !== undefined ? String(body.engine).trim() : current.engine,
        drivetrain: body.drivetrain !== undefined ? String(body.drivetrain).trim() : current.drivetrain,
        exterior_color: body.exterior_color !== undefined ? String(body.exterior_color).trim() : current.exterior_color,
        interior_color: body.interior_color !== undefined ? String(body.interior_color).trim() : current.interior_color,
        vin: body.vin !== undefined ? String(body.vin).trim() : current.vin,
        description: body.description !== undefined ? String(body.description).trim() : current.description,
        status: ['available', 'reserved', 'sold'].includes(body.status) ? body.status : current.status,
        featured: body.featured !== undefined ? Boolean(body.featured) : current.featured,
        hero_color: body.hero_color !== undefined ? String(body.hero_color) : current.hero_color,
        updated_at: new Date().toISOString()
      };
      db.vehicles[idx] = updated;

      if (Array.isArray(body.images)) {
        db.vehicle_images = db.vehicle_images.filter(img => img.vehicle_id !== current.id);
        body.images.forEach((img, orderIdx) => {
          const url = typeof img === 'string' ? img : img.image_url;
          if (!url) return;
          db.vehicle_images.push({
            id: (typeof img === 'object' && img.id) ? img.id : crypto.randomUUID(),
            vehicle_id: current.id,
            image_url: url,
            is_primary: typeof img === 'object' ? Boolean(img.is_primary) : orderIdx === 0,
            display_order: orderIdx
          });
        });
      }

      writeDB(db);
      return sendJSON(res, 200, enrichVehicle(updated, db));
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  // DELETE VEHICLE (ADMIN)
  if (pathname.startsWith('/api/vehicles/') && method === 'DELETE') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    const id = decodeURIComponent(pathname.slice('/api/vehicles/'.length));
    const db = readDB();
    const target = db.vehicles.find(v => v.id === id || v.slug === id);
    if (!target) return sendJSON(res, 404, { error: 'Vehículo no encontrado' });

    db.vehicles = db.vehicles.filter(v => v.id !== target.id);
    db.vehicle_images = db.vehicle_images.filter(img => img.vehicle_id !== target.id);
    writeDB(db);
    return sendJSON(res, 200, { ok: true, id: target.id });
  }

  // IMAGE UPLOAD (ADMIN)
  if (pathname === '/api/upload' && method === 'POST') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    return readJsonBody(req, 12 * 1024 * 1024).then(body => {
      const dataUrl = String(body.dataUrl || '');
      const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!m) return sendJSON(res, 400, { error: 'Formato de imagen inválido (use PNG, JPG o WebP).' });
      const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
      const buffer = Buffer.from(m[2], 'base64');
      const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      return sendJSON(res, 201, { url: `/uploads/${filename}` });
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  // LEADS
  if (pathname === '/api/leads' && method === 'POST') {
    return readJsonBody(req).then(body => {
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      if (!name || !phone) {
        return sendJSON(res, 400, { error: 'Nombre y teléfono son obligatorios.' });
      }
      const db = readDB();
      if (body.vehicle_id) {
        const v = db.vehicles.find(item => item.id === body.vehicle_id);
        if (v && v.status === 'sold' && body.lead_type === 'vehicle_inquiry') {
          return sendJSON(res, 400, { error: 'Este vehículo ya fue vendido y no acepta nuevas consultas de compra.' });
        }
      }
      const lead = {
        id: crypto.randomUUID(),
        name,
        email: String(body.email || '').trim(),
        phone,
        vehicle_id: body.vehicle_id || null,
        lead_type: ['vehicle_inquiry', 'financing', 'visit', 'contact'].includes(body.lead_type) ? body.lead_type : 'vehicle_inquiry',
        message: String(body.message || '').trim(),
        monthly_income: body.monthly_income ? Number(body.monthly_income) : null,
        down_payment: body.down_payment ? Number(body.down_payment) : null,
        status: 'new',
        created_at: new Date().toISOString()
      };
      db.leads.unshift(lead);
      writeDB(db);
      return sendJSON(res, 201, { ok: true, lead });
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  if (pathname === '/api/leads' && method === 'GET') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    const db = readDB();
    const leads = db.leads.map(l => {
      const v = db.vehicles.find(item => item.id === l.vehicle_id);
      return {
        ...l,
        vehicle_label: v ? `${v.year} ${v.brand} ${v.model}` : 'Consulta general',
        vehicle_slug: v ? v.slug : null
      };
    });
    return sendJSON(res, 200, { leads });
  }

  if (pathname.startsWith('/api/leads/') && method === 'PATCH') {
    if (!getAdminSession(req)) return sendJSON(res, 401, { error: 'No autorizado' });
    const id = decodeURIComponent(pathname.slice('/api/leads/'.length));
    return readJsonBody(req).then(body => {
      const db = readDB();
      const idx = db.leads.findIndex(l => l.id === id);
      if (idx === -1) return sendJSON(res, 404, { error: 'Consulta no encontrada' });
      if (!['new', 'contacted', 'negotiating', 'closed'].includes(body.status)) {
        return sendJSON(res, 400, { error: 'Estado inválido' });
      }
      db.leads[idx].status = body.status;
      writeDB(db);
      return sendJSON(res, 200, db.leads[idx]);
    }).catch(err => sendJSON(res, 400, { error: err.message }));
  }

  return sendJSON(res, 404, { error: 'Endpoint no encontrado' });
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname.startsWith('/api/')) {
    return handleApi(req, res, urlObj);
  }

  if (pathname === '/sitemap.xml') {
    const db = readDB();
    const base = `http://${req.headers.host || 'localhost:' + PORT}`;
    const staticRoutes = ['/', '/inventario', '/financiamiento', '/nosotros', '/contacto'];
    const vehicleRoutes = db.vehicles.map(v => `/inventario/${v.slug}`);
    const urls = [...staticRoutes, ...vehicleRoutes]
      .map(r => `  <url><loc>${base}${r}</loc><changefreq>daily</changefreq></url>`)
      .join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
    return res.end(xml);
  }

  if (pathname === '/robots.txt') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: http://${req.headers.host || 'localhost:' + PORT}/sitemap.xml\n`);
  }

  // Static files
  let safePath = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[\/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath === '/' ? 'index.html' : safePath);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
    });
    return fs.createReadStream(filePath).pipe(res);
  }

  // SPA fallback for clean routes
  const indexHtml = path.join(PUBLIC_DIR, 'index.html');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  fs.createReadStream(indexHtml).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Apex Motors server running at http://localhost:${PORT}`);
});
