-- Additive only: two new tables and one new view.
-- No DROP, UPDATE or DELETE on any existing table. Not run by v0; the owner reviews and runs it.
BEGIN;

CREATE TABLE IF NOT EXISTS lot_import_audit (
  id serial PRIMARY KEY,
  actor text NOT NULL,
  action text NOT NULL CHECK (action IN ('preview', 'rejected', 'committed')),
  file_name text,
  file_sha256 text NOT NULL CHECK (file_sha256 ~ '^[0-9a-f]{64}$'),
  row_count integer NOT NULL CHECK (row_count >= 0),
  inserted integer NOT NULL DEFAULT 0 CHECK (inserted >= 0),
  updated integer NOT NULL DEFAULT 0 CHECK (updated >= 0),
  lot_numbers jsonb NOT NULL DEFAULT '[]'::jsonb,
  errors jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lot_import_audit_created_at ON lot_import_audit (created_at DESC);

-- Columns ending in _private, plus year, reserve_aed, deposit_aed, papers_details, photo_files and notes,
-- are admin-only. Public code reads the imported_lots_public view below, which leaves them out.
CREATE TABLE IF NOT EXISTS imported_lots (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{1,120}$'),
  lot_no integer NOT NULL UNIQUE CHECK (lot_no BETWEEN 1 AND 9999),
  category text NOT NULL,
  brand text NOT NULL,
  model text NOT NULL,
  reference text,
  condition text NOT NULL CHECK (condition = 'New'),
  box_and_papers boolean NOT NULL,
  starting_bid_aed integer CHECK (starting_bid_aed IS NULL OR starting_bid_aed > 0),
  papers_details text,
  year integer CHECK (year IS NULL OR year BETWEEN 1900 AND 2100),
  serial_private text,
  reserve_aed integer CHECK (reserve_aed IS NULL OR reserve_aed > 0),
  deposit_aed integer CHECK (deposit_aed IS NULL OR deposit_aed > 0),
  photo_files jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  import_id integer NOT NULL REFERENCES lot_import_audit (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE VIEW imported_lots_public AS
  SELECT id, slug, lot_no, category, brand, model, reference, condition, box_and_papers, starting_bid_aed
  FROM imported_lots;

COMMIT;
