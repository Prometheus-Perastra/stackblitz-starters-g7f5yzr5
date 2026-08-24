/*
# Add import source, agency, and availability tracking columns

## Overview
Extends the existing buyers and properties tables to support:
1. Importing listings from external real estate websites (source URL, source name)
2. Tracking which agency a lead/listing came from (agency_name, agency_email)
3. Cross-checking availability status (availability_checked_at, availability_status)
4. A unique hash for duplicate detection (source_hash)

## Changes to `properties` table
- source_url (text, nullable) — original listing URL on the real estate website
- source_name (text, nullable) — name of the portal (e.g. Idealista, Imovirtual)
- source_hash (text, nullable) — normalized hash for duplicate detection
- agency_name (text, nullable) — agency that listed the property
- agency_email (text, nullable) — agency contact email
- agency_phone (text, nullable) — agency contact phone
- availability_checked_at (timestamptz, nullable) — last time availability was verified
- availability_status (text, default 'unknown') — unknown / available / unavailable / under_contract

## Changes to `buyers` table
- agency_name (text, nullable) — agency that referred the buyer lead
- agency_email (text, nullable) — agency contact email
- agency_phone (text, nullable) — agency contact phone
- source_name (text, nullable) — where the lead came from
- source_hash (text, nullable) — normalized hash for duplicate detection

## Security
- No RLS policy changes needed — existing CRUD policies already cover new columns.
- New columns are nullable so existing rows are unaffected.

## Notes
1. Uses DO $$ ... IF NOT EXISTS ... END $$ blocks for idempotent column additions.
2. No data is lost — all new columns are additive with nullable defaults.
3. An index on source_hash enables fast duplicate lookups.
*/

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'source_url') THEN
    ALTER TABLE properties ADD COLUMN source_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'source_name') THEN
    ALTER TABLE properties ADD COLUMN source_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'source_hash') THEN
    ALTER TABLE properties ADD COLUMN source_hash text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'agency_name') THEN
    ALTER TABLE properties ADD COLUMN agency_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'agency_email') THEN
    ALTER TABLE properties ADD COLUMN agency_email text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'agency_phone') THEN
    ALTER TABLE properties ADD COLUMN agency_phone text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'availability_checked_at') THEN
    ALTER TABLE properties ADD COLUMN availability_checked_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'availability_status') THEN
    ALTER TABLE properties ADD COLUMN availability_status text NOT NULL DEFAULT 'unknown';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'buyers' AND column_name = 'agency_name') THEN
    ALTER TABLE buyers ADD COLUMN agency_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'buyers' AND column_name = 'agency_email') THEN
    ALTER TABLE buyers ADD COLUMN agency_email text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'buyers' AND column_name = 'agency_phone') THEN
    ALTER TABLE buyers ADD COLUMN agency_phone text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'buyers' AND column_name = 'source_name') THEN
    ALTER TABLE buyers ADD COLUMN source_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'buyers' AND column_name = 'source_hash') THEN
    ALTER TABLE buyers ADD COLUMN source_hash text;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_properties_source_hash ON properties(source_hash);
CREATE INDEX IF NOT EXISTS idx_buyers_source_hash ON buyers(source_hash);
CREATE INDEX IF NOT EXISTS idx_properties_source_url ON properties(source_url);
CREATE INDEX IF NOT EXISTS idx_properties_availability ON properties(availability_status);