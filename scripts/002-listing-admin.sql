-- Owner-entered listing details layered over the v0-cms product files.
-- A NULL column means the owner has not set that field; it is never defaulted.
CREATE TABLE IF NOT EXISTS listing_overrides (
  slug text PRIMARY KEY,
  price_aed numeric(12, 2) CHECK (price_aed IS NULL OR price_aed >= 0),
  inventory_status text CHECK (inventory_status IS NULL OR inventory_status IN ('available', 'reserved', 'sold')),
  condition text CHECK (condition IS NULL OR condition IN ('new', 'pre-owned', 'vintage')),
  authenticity_details text CHECK (authenticity_details IS NULL OR length(authenticity_details) <= 2000),
  reference text CHECK (reference IS NULL OR length(reference) <= 80),
  owner_publish boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS listing_photos (
  id serial PRIMARY KEY,
  listing_slug text NOT NULL,
  blob_pathname text NOT NULL UNIQUE,
  source text NOT NULL CHECK (source IN ('owner', 'supplier', 'brand-press', 'illustrative')),
  permission_by text,
  evidence text,
  alt_text text NOT NULL CHECK (length(alt_text) BETWEEN 1 AND 300),
  position integer NOT NULL,
  is_main boolean NOT NULL DEFAULT false,
  width integer NOT NULL,
  height integer NOT NULL,
  bytes integer NOT NULL,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Every non-illustrative photo must record who gave permission and the evidence.
  CONSTRAINT listing_photos_permission_required CHECK (
    source = 'illustrative' OR (length(btrim(coalesce(permission_by, ''))) > 0 AND length(btrim(coalesce(evidence, ''))) > 0)
  )
);
CREATE INDEX IF NOT EXISTS listing_photos_slug_idx ON listing_photos (listing_slug, position);
CREATE UNIQUE INDEX IF NOT EXISTS listing_photos_one_main_idx ON listing_photos (listing_slug) WHERE is_main;

CREATE TABLE IF NOT EXISTS listing_audit (
  id serial PRIMARY KEY,
  listing_slug text NOT NULL,
  actor text NOT NULL,
  field text NOT NULL,
  old_value text,
  new_value text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS listing_audit_slug_idx ON listing_audit (listing_slug, created_at DESC);
