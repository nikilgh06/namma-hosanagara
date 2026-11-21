-- ============================================================================
-- NAMMA HOSANAGARA (ನಮ್ಮ ಹೊಸನಗರ) - SUPABASE POSTGRESQL SCHEMA
-- Scope: all taluks of Shivamogga district; rollout Hosanagara -> Sagar.
--
-- Target schema for when the file store (src/lib/server/db.ts) is replaced.
-- Security model:
--   * RLS is ON for every table. The anon key can only SELECT public rows.
--   * All writes go through Next.js route handlers using the service-role key
--     (which bypasses RLS) after the handler has checked the session.
-- APMC/grain tables are deferred: see supabase/future/apmc.sql.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. TALUKS
CREATE TABLE IF NOT EXISTS taluks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_en VARCHAR(60) UNIQUE NOT NULL,
    name_kn VARCHAR(60) NOT NULL,
    is_launched BOOLEAN NOT NULL DEFAULT FALSE,  -- visible in public listing
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. LOCATIONS (village / gram panchayat)
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    taluk_id UUID NOT NULL REFERENCES taluks(id) ON DELETE RESTRICT,
    hobli_name_en VARCHAR(100) NOT NULL,
    hobli_name_kn VARCHAR(100) NOT NULL,
    gram_panchayat_en VARCHAR(100) NOT NULL,
    gram_panchayat_kn VARCHAR(100) NOT NULL,
    village_name_en VARCHAR(150) NOT NULL,
    village_name_kn VARCHAR(150) NOT NULL,
    pincode VARCHAR(6),
    latitude NUMERIC(9, 6),   -- enables "nearest provider" later
    longitude NUMERIC(9, 6),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_locations_taluk ON locations (taluk_id);
CREATE INDEX IF NOT EXISTS idx_locations_village ON locations
    USING gin (village_name_en gin_trgm_ops, village_name_kn gin_trgm_ops);

-- 3. SERVICE CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(60) UNIQUE NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    name_kn VARCHAR(100) NOT NULL,
    section_id VARCHAR(20) NOT NULL CHECK (section_id IN ('agri', 'repair', 'transport', 'daily')),
    icon_name VARCHAR(50) NOT NULL,
    keywords TEXT[] NOT NULL DEFAULT '{}',   -- search synonyms
    display_order INT NOT NULL DEFAULT 0,
    is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. SERVICE PROVIDERS
CREATE TABLE IF NOT EXISTS service_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    base_location_id UUID NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    name_en VARCHAR(150) NOT NULL,
    name_kn VARCHAR(150) NOT NULL,
    primary_phone VARCHAR(10) UNIQUE NOT NULL CHECK (primary_phone ~ '^[6-9][0-9]{9}$'),
    whatsapp_number VARCHAR(10) CHECK (whatsapp_number ~ '^[6-9][0-9]{9}$'),
    short_address_kn VARCHAR(255),
    experience_years INT CHECK (experience_years BETWEEN 0 AND 60),
    photo_url TEXT,
    status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
    is_available_today BOOLEAN NOT NULL DEFAULT TRUE,
    total_calls_count INT NOT NULL DEFAULT 0,
    thumbs_up_count INT NOT NULL DEFAULT 0,
    consent_at TIMESTAMPTZ,     -- DPDP Act: when the provider agreed to be listed
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_providers_category ON service_providers (category_id);
CREATE INDEX IF NOT EXISTS idx_providers_location ON service_providers (base_location_id);
CREATE INDEX IF NOT EXISTS idx_providers_status ON service_providers (status);
CREATE INDEX IF NOT EXISTS idx_providers_search ON service_providers
    USING gin (name_en gin_trgm_ops, name_kn gin_trgm_ops);

-- 5. CONTACT EVENTS (call / WhatsApp taps) — lead history for analytics and
-- future commission. total_calls_count is a denormalized rollup of this.
CREATE TABLE IF NOT EXISTS contact_events (
    id BIGSERIAL PRIMARY KEY,
    provider_id UUID NOT NULL REFERENCES service_providers(id) ON DELETE CASCADE,
    channel VARCHAR(10) NOT NULL CHECK (channel IN ('call', 'whatsapp')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_events_provider ON contact_events (provider_id, created_at);

-- 6. COMMISSION RULES (future monetization; onboarding is free for now)
-- A row with provider_id NULL is the default for the category; a row with
-- provider_id set overrides it for a negotiated deal. Kept out of the public
-- tables so the anon key can never read it.
CREATE TABLE IF NOT EXISTS commission_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    provider_id UUID REFERENCES service_providers(id) ON DELETE CASCADE,
    percent NUMERIC(5, 2) NOT NULL CHECK (percent BETWEEN 0 AND 100),
    effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE NULLS NOT DISTINCT (category_id, provider_id, effective_from)
);

-- 7. ADMIN USERS (link to Supabase auth.users when admin phone login is added)
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID UNIQUE,
    phone VARCHAR(10) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'field_agent')),
    taluk_scope UUID REFERENCES taluks(id),   -- NULL = all taluks
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. ROW LEVEL SECURITY — enabled on EVERY table.
ALTER TABLE taluks ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Public reference data
CREATE POLICY "Public read taluks" ON taluks FOR SELECT USING (TRUE);
CREATE POLICY "Public read active locations" ON locations FOR SELECT USING (is_active);
CREATE POLICY "Public read active categories" ON categories FOR SELECT USING (is_active);

-- Only VERIFIED providers in LAUNCHED taluks are public. Availability is not a
-- visibility rule: busy providers stay listed with a "busy today" badge.
CREATE POLICY "Public read verified providers in launched taluks" ON service_providers
    FOR SELECT USING (
        status = 'verified'
        AND EXISTS (
            SELECT 1 FROM locations l JOIN taluks t ON t.id = l.taluk_id
            WHERE l.id = service_providers.base_location_id AND t.is_launched
        )
    );

-- contact_events, commission_rules, admin_users: no policies => no anon access.

-- 9. SEED: taluks (locations/categories mirror src/lib/catalog.ts)
INSERT INTO taluks (name_en, name_kn, is_launched) VALUES
    ('Hosanagara', 'ಹೊಸನಗರ', TRUE),
    ('Sagar', 'ಸಾಗರ', TRUE),
    ('Thirthahalli', 'ತೀರ್ಥಹಳ್ಳಿ', FALSE),
    ('Shivamogga', 'ಶಿವಮೊಗ್ಗ', FALSE),
    ('Bhadravathi', 'ಭದ್ರಾವತಿ', FALSE),
    ('Shikaripura', 'ಶಿಕಾರಿಪುರ', FALSE),
    ('Soraba', 'ಸೊರಬ', FALSE)
ON CONFLICT (name_en) DO NOTHING;
