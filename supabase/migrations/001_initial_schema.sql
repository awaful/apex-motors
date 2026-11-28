-- Apex Motors — Production PostgreSQL + Supabase Schema
-- Includes tables, constraints, indexes, triggers, storage bucket, and RLS policies.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. VEHICLES
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    version TEXT DEFAULT '',
    year INTEGER NOT NULL CHECK (year >= 1990 AND year <= 2030),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    mileage INTEGER NOT NULL DEFAULT 0 CHECK (mileage >= 0),
    transmission TEXT NOT NULL,
    fuel_type TEXT NOT NULL,
    body_type TEXT NOT NULL DEFAULT 'SUV',
    engine TEXT NOT NULL DEFAULT '',
    drivetrain TEXT NOT NULL DEFAULT 'AWD',
    exterior_color TEXT NOT NULL DEFAULT '',
    interior_color TEXT NOT NULL DEFAULT '',
    vin TEXT DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold')),
    featured BOOLEAN NOT NULL DEFAULT false,
    hero_color TEXT NOT NULL DEFAULT '#1a2332',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_slug ON public.vehicles(slug);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON public.vehicles(status);
CREATE INDEX IF NOT EXISTS idx_vehicles_brand ON public.vehicles(brand);
CREATE INDEX IF NOT EXISTS idx_vehicles_price ON public.vehicles(price);
CREATE INDEX IF NOT EXISTS idx_vehicles_featured ON public.vehicles(featured) WHERE featured = true;

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON public.vehicles;
CREATE TRIGGER trg_vehicles_updated_at
    BEFORE UPDATE ON public.vehicles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. VEHICLE IMAGES
CREATE TABLE IF NOT EXISTS public.vehicle_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_images_vehicle ON public.vehicle_images(vehicle_id, display_order);

-- 3. LEADS / INQUIRIES
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    phone TEXT NOT NULL,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    lead_type TEXT NOT NULL DEFAULT 'vehicle_inquiry' CHECK (lead_type IN ('vehicle_inquiry', 'financing', 'visit', 'contact')),
    message TEXT DEFAULT '',
    monthly_income NUMERIC(12, 2),
    down_payment NUMERIC(12, 2),
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'negotiating', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_vehicle ON public.leads(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_leads_created ON public.leads(created_at DESC);

-- 4. SITE SETTINGS (Single-row configuration)
CREATE TABLE IF NOT EXISTS public.site_settings (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    dealer_name TEXT NOT NULL DEFAULT 'Apex Motors',
    logo_url TEXT DEFAULT '',
    whatsapp_number TEXT NOT NULL DEFAULT '18095550190',
    phone TEXT NOT NULL DEFAULT '+1 (809) 555-0190',
    address TEXT NOT NULL DEFAULT 'Av. Abraham Lincoln 452, Santo Domingo (Demo)',
    email TEXT NOT NULL DEFAULT 'concierge@apexmotors.example',
    social_links JSONB NOT NULL DEFAULT '{"instagram":"https://instagram.com","facebook":"https://facebook.com","youtube":"https://youtube.com"}'::jsonb,
    business_hours JSONB NOT NULL DEFAULT '{"weekdays":"9:00 AM - 7:00 PM","saturday":"9:00 AM - 5:00 PM","sunday":"Cita previa"}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Helper: verify admin role in JWT app_metadata
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        auth.role() = 'authenticated'
        AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Vehicles: public read, admin write
CREATE POLICY "Public can read vehicles" ON public.vehicles
    FOR SELECT USING (true);
CREATE POLICY "Admins can insert vehicles" ON public.vehicles
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update vehicles" ON public.vehicles
    FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete vehicles" ON public.vehicles
    FOR DELETE USING (public.is_admin());

-- Vehicle Images: public read, admin write
CREATE POLICY "Public can read vehicle_images" ON public.vehicle_images
    FOR SELECT USING (true);
CREATE POLICY "Admins can insert vehicle_images" ON public.vehicle_images
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update vehicle_images" ON public.vehicle_images
    FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete vehicle_images" ON public.vehicle_images
    FOR DELETE USING (public.is_admin());

-- Leads: public can submit (INSERT), only admins can view/update/delete
CREATE POLICY "Public can submit leads" ON public.leads
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can read leads" ON public.leads
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update leads" ON public.leads
    FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete leads" ON public.leads
    FOR DELETE USING (public.is_admin());

-- Site Settings: public read, admin update
CREATE POLICY "Public can read site_settings" ON public.site_settings
    FOR SELECT USING (true);
CREATE POLICY "Admins can update site_settings" ON public.site_settings
    FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ==========================================
-- SUPABASE STORAGE BUCKET
-- ==========================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('vehicle-images', 'vehicle-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read vehicle-images" ON storage.objects
    FOR SELECT USING (bucket_id = 'vehicle-images');
CREATE POLICY "Admins upload vehicle-images" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'vehicle-images' AND public.is_admin());
CREATE POLICY "Admins delete vehicle-images" ON storage.objects
    FOR DELETE USING (bucket_id = 'vehicle-images' AND public.is_admin());
