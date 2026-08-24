export type BuyerStatus = 'active' | 'matched' | 'closed';
export type PropertyStatus = 'available' | 'under_contract' | 'sold';
export type MatchStatus = 'pending' | 'introduced' | 'rejected' | 'closed';
export type AvailabilityStatus = 'unknown' | 'available' | 'unavailable' | 'sold' | 'under_contract';

export interface Buyer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  budget_min: number;
  budget_max: number;
  preferred_location: string;
  property_type: string;
  bedrooms_min: number;
  bathrooms_min: number;
  gdpr_consent: boolean;
  status: BuyerStatus;
  notes: string | null;
  created_at: string;
  agency_name: string | null;
  agency_email: string | null;
  agency_phone: string | null;
  source_name: string | null;
  source_hash: string | null;
}

export interface Property {
  id: string;
  title: string;
  address: string;
  location: string;
  price: number;
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  area_sqm: number | null;
  seller_name: string;
  seller_email: string;
  seller_phone: string | null;
  gdpr_consent: boolean;
  status: PropertyStatus;
  image_url: string | null;
  created_at: string;
  source_url: string | null;
  source_name: string | null;
  source_hash: string | null;
  agency_name: string | null;
  agency_email: string | null;
  agency_phone: string | null;
  availability_checked_at: string | null;
  availability_status: AvailabilityStatus;
}

export interface Match {
  id: string;
  buyer_id: string;
  property_id: string;
  match_score: number;
  status: MatchStatus;
  projected_commission: number;
  agent_split: number;
  introduced_at: string | null;
  notes: string | null;
  created_at: string;
  buyer?: Buyer;
  property?: Property;
}

export interface MatchInput {
  buyer: Buyer;
  property: Property;
}

export const PROPERTY_TYPES = [
  'T1 Studio',
  'T2 Apartment',
  'T3 Apartment',
  'T3 House',
  'T4 House',
  'Villa',
  'Penthouse',
  'Land',
  'Commercial',
  'Any',
] as const;

export const LOCATIONS = [
  'Lisbon',
  'Porto',
  'Cascais',
  'Sintra',
  'Estoril',
  'Almada',
  'Oeiras',
  'Coimbra',
  'Faro',
  'Madeira',
] as const;

export const COMMISSION_RATE = 0.05;
export const AGENT_SPLIT_RATE = 0.5;

// Known real estate portals for import source recognition
export const REAL_ESTATE_PORTALS = [
  'idealista.pt',
  'imovirtual.com',
  'casa.sapo.pt',
  'remax.pt',
  'era.pt',
  'century21.pt',
  'zome.pt',
  'supercasa.pt',
  'olx.pt',
  'imodata.pt',
] as const;

export function detectPortal(url: string): string | null {
  const lower = url.toLowerCase();
  for (const portal of REAL_ESTATE_PORTALS) {
    if (lower.includes(portal)) return portal;
  }
  return null;
}
