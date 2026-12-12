-- Additive only: new tables, no changes to existing data.
CREATE TABLE IF NOT EXISTS enquiries (
  id serial PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('contact', 'consign')),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  listing_slug text,
  auction_date text,
  details jsonb,
  photo_pathnames jsonb NOT NULL DEFAULT '[]'::jsonb,
  client_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enquiries_client_key_created_at ON enquiries (client_key, created_at);

CREATE TABLE IF NOT EXISTS listing_inclusions (
  slug text PRIMARY KEY,
  box boolean,
  papers boolean,
  condition_report boolean,
  invoice boolean,
  updated_by text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
