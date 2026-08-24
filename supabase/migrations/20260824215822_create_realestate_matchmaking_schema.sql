/*
# Real Estate Matchmaking Schema

## Overview
Creates the core data model for a GDPR-compliant real estate matchmaking platform.
Agents and agency owners register buyer requirements and seller properties; the
system cross-references them into scored matches with projected commission data.

## Tables

### buyers
- id (uuid PK)
- name (text) — buyer's full name
- email (text) — contact email
- phone (text, nullable) — contact phone
- budget_min (numeric) — minimum budget
- budget_max (numeric) — maximum budget
- preferred_location (text) — desired location/city
- property_type (text) — desired property type (T1 Studio, T2 Apartment, T3 House, etc.)
- bedrooms_min (integer, default 1) — minimum bedrooms
- bathrooms_min (integer, default 1) — minimum bathrooms
- gdpr_consent (boolean, default false) — GDPR processing consent
- status (text, default 'active') — active / matched / closed
- notes (text, nullable) — free-form notes
- created_at (timestamptz)

### properties
- id (uuid PK)
- title (text) — listing title
- address (text) — property address
- location (text) — city/area
- price (numeric) — asking price
- property_type (text) — property type
- bedrooms (integer) — number of bedrooms
- bathrooms (integer) — number of bathrooms
- area_sqm (numeric, nullable) — area in square meters
- seller_name (text) — seller's name
- seller_email (text) — seller contact
- seller_phone (text, nullable) — seller phone
- gdpr_consent (boolean, default false) — GDPR processing consent
- status (text, default 'available') — available / under_contract / sold
- image_url (text, nullable) — listing photo URL
- created_at (timestamptz)

### matches
- id (uuid PK)
- buyer_id (uuid FK → buyers)
- property_id (uuid FK → properties)
- match_score (integer 0–100) — algorithmic compatibility score
- status (text, default 'pending') — pending / introduced / rejected / closed
- projected_commission (numeric) — estimated commission at 5%
- agent_split (numeric) — agent's 50% share
- introduced_at (timestamptz, nullable)
- notes (text, nullable)
- created_at (timestamptz)

## Security
- RLS enabled on all three tables.
- Single-tenant (no auth screen): policies use TO anon, authenticated with USING (true)
  because the app is intentionally shared/public in this context.
- CRUD policies for each table (select/insert/update/delete).

## Notes
1. Commission rate is 5%, agent split is 50% of that — stored on the match row at creation.
2. match_score is computed by the application matching algorithm and stored.
3. All tables are safe to re-run (IF NOT EXISTS).
*/