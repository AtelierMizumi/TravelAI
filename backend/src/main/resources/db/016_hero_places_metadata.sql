BEGIN;
ALTER TABLE places ADD COLUMN IF NOT EXISTS hero_order integer;
ALTER TABLE places ADD COLUMN IF NOT EXISTS hero_tagline varchar(600);
ALTER TABLE places ADD COLUMN IF NOT EXISTS hero_accent varchar(32);
COMMIT;
