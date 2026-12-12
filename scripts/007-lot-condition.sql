-- Allows real conditions for imported lots and adds a public note (for example aftermarket stones).
-- Changes one CHECK constraint, adds one nullable column and extends the public view.
-- No row is updated or deleted. Run once, after review; not run by the build.
BEGIN;

ALTER TABLE imported_lots DROP CONSTRAINT IF EXISTS imported_lots_condition_check;
ALTER TABLE imported_lots ADD CONSTRAINT imported_lots_condition_check
  CHECK (condition IN ('New', 'Unworn', 'Pre-owned - excellent', 'Pre-owned - good', 'Pre-owned - fair'));

ALTER TABLE imported_lots ADD COLUMN IF NOT EXISTS public_notes text;

-- New columns must come last for CREATE OR REPLACE VIEW. Private columns stay out.
CREATE OR REPLACE VIEW imported_lots_public AS
  SELECT id, slug, lot_no, category, brand, model, reference, condition, box_and_papers, starting_bid_aed, public_notes
  FROM imported_lots;

COMMIT;
