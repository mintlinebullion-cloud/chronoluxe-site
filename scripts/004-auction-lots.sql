-- Lot catalogue per auction date. Lots are added only by the owner in /admin/auctions.
CREATE TABLE IF NOT EXISTS auction_lots (
  id serial PRIMARY KEY,
  auction_date text NOT NULL CHECK (auction_date ~ '^\d{4}-\d{2}-\d{2}$'),
  listing_slug text NOT NULL,
  lot_number integer NOT NULL CHECK (lot_number > 0),
  estimate_low_aed integer NOT NULL CHECK (estimate_low_aed > 0),
  estimate_high_aed integer NOT NULL CHECK (estimate_high_aed >= estimate_low_aed),
  condition_report text NOT NULL CHECK (length(condition_report) BETWEEN 1 AND 4000),
  documents text CHECK (documents IS NULL OR length(documents) <= 1000),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS auction_lots_date_listing ON auction_lots (auction_date, listing_slug);
CREATE UNIQUE INDEX IF NOT EXISTS auction_lots_date_number ON auction_lots (auction_date, lot_number);
