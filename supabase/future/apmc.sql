-- ============================================================================
-- FUTURE: APMC prices + grain marketplace (NOT LAUNCHED)
-- Apply only when NEXT_PUBLIC_FEATURE_APMC goes live. See src/features/apmc/README.md
-- ============================================================================

CREATE TABLE IF NOT EXISTS apmc_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    market_name_en VARCHAR(80) NOT NULL,
    market_name_kn VARCHAR(80) NOT NULL,
    commodity_en VARCHAR(100) NOT NULL,
    commodity_kn VARCHAR(100) NOT NULL,
    variety_en VARCHAR(100) NOT NULL,
    variety_kn VARCHAR(100) NOT NULL,
    min_price NUMERIC(10, 2) NOT NULL CHECK (min_price > 0),
    modal_price NUMERIC(10, 2) NOT NULL,
    max_price NUMERIC(10, 2) NOT NULL,
    rate_date DATE NOT NULL,
    posted_by UUID,               -- trader/APMC account, once that role exists
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (min_price <= modal_price AND modal_price <= max_price),
    UNIQUE (market_name_en, commodity_en, variety_en, rate_date)
);

-- Farmers posting grain to sell / buy.
CREATE TABLE IF NOT EXISTS grain_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kind VARCHAR(4) NOT NULL CHECK (kind IN ('sell', 'buy')),
    commodity_en VARCHAR(100) NOT NULL,
    variety_en VARCHAR(100),
    quantity_quintal NUMERIC(10, 2) NOT NULL CHECK (quantity_quintal > 0),
    expected_price NUMERIC(10, 2),
    location_id UUID REFERENCES locations(id),
    contact_phone VARCHAR(10) NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE apmc_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE grain_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read rates" ON apmc_rates FOR SELECT USING (TRUE);
CREATE POLICY "Public read open grain requests" ON grain_requests FOR SELECT USING (status = 'open');
