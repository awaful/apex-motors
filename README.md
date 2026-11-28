# Apex Motors — Plataforma Digital Automotriz

Plataforma web de concesionario automotriz de alta gama inspirada en la dirección visual de **HalvenMotos**, construida con arquitectura limpia, rendimiento optimizado y backend real.

## Características principales

- **Hero Carousel Cinematográfico (`public/js/heroCarousel.js`)**:
  - Controlado por una única variable de progreso `pos` (bucle infinito).
  - Curva `cubic-bezier(0.51, 0, 0, 0.98)` de `1400 ms` evaluada por bisección e inversa exacta para transiciones sin saltos al soltar el arrastre.
  - Recorte de estudio + sombra elíptica de 4 capas en canvas `2048×1024`.
  - Gradiente de fondo dinámico de 12 paradas interpolado en RGB por fotograma.
  - Navegación con flechas, arrastre táctil/mouse con inercia (`> 0.45 px/ms`), autoplay con pausa inteligente y soporte `prefers-reduced-motion`.
- **Catálogo de Inventario (`/inventario`)**:
  - 10 filtros combinables (búsqueda, marca, tipo, transmisión, combustible, tracción, año mín/máx, precio mín/máx, kilometraje, estado).
  - 5 modos de ordenamiento, chips de filtros activos, paginación y diseño adaptable.
- **Ficha Individual (`/inventario/:slug`)**:
  - Galería interactiva con miniaturas y Lightbox fullscreen.
  - Calculadora de financiamiento estimativa.
  - Botón dinámico de WhatsApp (bloqueado automáticamente si el estado es `Vendido`).
  - Formularios de consulta y agendar visita conectados al backend.
- **Páginas Comerciales**: `/financiamiento`, `/nosotros`, `/contacto`.
- **Panel Administrativo (`/admin`)**:
  - Autenticación con sesión firmada HMAC-SHA256 (`HttpOnly` cookie + Bearer).
  - KPIs en tiempo real, CRUD completo de vehículos, subida de imágenes, cambio de estado (`Disponible` / `Reservado` / `Vendido`), gestión de leads y configuración del sitio.
- **SEO**: `sitemap.xml` dinámico, `robots.txt`, URLs amigables y Open Graph.

## Cómo ejecutar localmente

```powershell
& "C:\Users\khaur\AppData\Roaming\Antigravity\bin\agy-node.cmd" server.js
```
Luego abre `http://localhost:3000`.

## Credenciales y conexión a Supabase

1. Copia `.env.example` a `.env`.
2. Para **modo local** (base de datos persistente en `data/db.json` + subida de archivos en `public/uploads/`):
   - Configura `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `.env`.
   - Credenciales de demostración por defecto en `.env.example`: `admin@apexmotors.example` / `ApexAdmin!2026`.
3. Para **producción con Supabase**:
   - Ejecuta `supabase/migrations/001_initial_schema.sql` en el SQL Editor de tu proyecto Supabase (crea `vehicles`, `vehicle_images`, `leads`, `site_settings`, índices, triggers, bucket `vehicle-images` y políticas **RLS**).
   - Configura `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` en `.env`.
   - Crea un usuario administrador en Supabase Auth con `app_metadata: { "role": "admin" }`.
