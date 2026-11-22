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
    -- '' after a DPDP erasure, so not UNIQUE at column level (see partial index below).
    primary_phone VARCHAR(10) NOT NULL CHECK (primary_phone = '' OR primary_phone ~ '^[6-9][0-9]{9}$'),
    whatsapp_number VARCHAR(10) CHECK (whatsapp_number ~ '^[6-9][0-9]{9}$'),
    short_address_kn VARCHAR(255),
    experience_years INT CHECK (experience_years BETWEEN 0 AND 60),
    photo_url TEXT,
    status VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
    is_available_today BOOLEAN NOT NULL DEFAULT TRUE,
    total_calls_count INT NOT NULL DEFAULT 0,
    thumbs_up_count INT NOT NULL DEFAULT 0,
    thumbs_down_count INT NOT NULL DEFAULT 0,
    -- Provider-editable profile
    description_kn VARCHAR(300),
    serves_entire_taluk BOOLEAN NOT NULL DEFAULT FALSE,
    charges_note VARCHAR(80),
    team_size INT CHECK (team_size BETWEEN 1 AND 100),
    busy_until DATE,                       -- IST; available again the day after
    -- GPS of the shop/work place. Never exposed by the public API: listings get
    -- a computed distance; directions only when show_on_map is TRUE.
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    location_accuracy_m INT,
    location_captured_at TIMESTAMPTZ,
    show_on_map BOOLEAN NOT NULL DEFAULT FALSE,
    pin_hash TEXT,                         -- PIN login mode; scrypt "salt:hash"
    consent_at TIMESTAMPTZ,                -- DPDP Act: when the provider agreed to be listed
    verified_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    review_note VARCHAR(200),              -- rejection reason shown to the provider
    archived_at TIMESTAMPTZ,               -- never hard-deleted; archive instead
    erased_at TIMESTAMPTZ,                 -- personal details wiped on request
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_providers_phone ON service_providers (primary_phone) WHERE primary_phone <> '';

-- Up to 2 extra services, and the villages served besides the base village.
CREATE TABLE IF NOT EXISTS provider_extra_categories (
    provider_id UUID NOT NULL REFERENCES service_providers(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    PRIMARY KEY (provider_id, category_id)
);
CREATE TABLE IF NOT EXISTS provider_service_villages (
    provider_id UUID NOT NULL REFERENCES service_providers(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    PRIMARY KEY (provider_id, location_id)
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

-- 5b. VILLAGERS (name + phone, unverified), their saved contacts, ratings, reports
CREATE TABLE IF NOT EXISTS app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(80) NOT NULL,
    phone VARCHAR(10) NOT NULL,            -- '' after erasure
    erased_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_phone ON app_users (phone) WHERE phone <> '';

CREATE TABLE IF NOT EXISTS saved_providers (
    user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES service_providers(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, provider_id)
);
CREATE TABLE IF NOT EXISTS ratings (
    user_id UUID NOT NULL REFERENCES app_users(id),
    provider_id UUID NOT NULL REFERENCES service_providers(id),
    vote VARCHAR(4) NOT NULL CHECK (vote IN ('up', 'down', 'skip')),
    at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, provider_id)
);
CREATE TABLE IF NOT EXISTS provider_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES service_providers(id),
    user_id UUID NOT NULL REFERENCES app_users(id),
    reason VARCHAR(20) NOT NULL CHECK (reason IN ('wrong_number', 'not_reachable', 'other')),
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    at TIMESTAMPTZ DEFAULT NOW()
);
-- Who changed what: admin actions, provider profile edits, logins (no hard deletes anywhere).
CREATE TABLE IF NOT EXISTS audit_log (
    id BIGSERIAL PRIMARY KEY,
    at TIMESTAMPTZ DEFAULT NOW(),
    actor VARCHAR(60) NOT NULL,
    action VARCHAR(40) NOT NULL,
    target VARCHAR(60),
    detail TEXT,
    ip VARCHAR(45)
);
-- Aggregated search terms, no user identity (analytics: "searches with no result").
CREATE TABLE IF NOT EXISTS search_stats (
    q VARCHAR(60) PRIMARY KEY,
    count INT NOT NULL DEFAULT 0,
    zero_results INT NOT NULL DEFAULT 0,
    last_at TIMESTAMPTZ DEFAULT NOW()
);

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
ALTER TABLE provider_extra_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_service_villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_stats ENABLE ROW LEVEL SECURITY;

-- Public reference data
CREATE POLICY "Public read taluks" ON taluks FOR SELECT USING (TRUE);
CREATE POLICY "Public read active locations" ON locations FOR SELECT USING (is_active);
CREATE POLICY "Public read active categories" ON categories FOR SELECT USING (is_active);

-- Only VERIFIED providers in LAUNCHED taluks are public. Availability is not a
-- visibility rule: busy providers stay listed with a "busy today" badge.
CREATE POLICY "Public read verified providers in launched taluks" ON service_providers
    FOR SELECT USING (
        status = 'verified' AND archived_at IS NULL AND erased_at IS NULL
        AND EXISTS (
            SELECT 1 FROM locations l JOIN taluks t ON t.id = l.taluk_id
            WHERE l.id = service_providers.base_location_id AND t.is_launched
        )
    );

-- Everything else (users, ratings, reports, audit, searches, commission, admins,
-- and the provider table's phone/GPS/PIN columns) has no anon policy: the app reads
-- it server-side with the service-role key. Note the provider SELECT policy above
-- exposes whole rows to the anon key — before going live, revoke anon SELECT on
-- service_providers and expose a view with only the safe public columns, so phone,
-- GPS and pin_hash can't be read directly through the Supabase API.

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
