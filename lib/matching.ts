import { Buyer, Property, COMMISSION_RATE, AGENT_SPLIT_RATE } from './types';

/**
 * Calculate a compatibility score (0-100) between a buyer and a property.
 *
 * Scoring breakdown:
 *  - Budget fit:        35 pts max (price within budget range = full; scaled if close)
 *  - Location match:    25 pts max (exact match = full; case-insensitive partial = 12)
 *  - Property type:     20 pts max (exact = full; "Any" buyer = 15)
 *  - Bedrooms:          10 pts max (meets minimum = full; scaled if 1 short)
 *  - Bathrooms:         10 pts max (meets minimum = full; scaled if 1 short)
 */
export function calculateMatchScore(buyer: Buyer, property: Property): number {
  let score = 0;

  // Budget fit (35 pts)
  if (property.price >= buyer.budget_min && property.price <= buyer.budget_max) {
    score += 35;
  } else if (property.price < buyer.budget_min) {
    const ratio = property.price / buyer.budget_min;
    score += Math.round(35 * Math.max(0, ratio));
  } else {
    const overage = property.price - buyer.budget_max;
    const tolerance = buyer.budget_max * 0.1;
    if (overage <= tolerance) {
      score += Math.round(35 * (1 - overage / tolerance));
    }
  }

  // Location match (25 pts)
  const buyerLoc = buyer.preferred_location.toLowerCase().trim();
  const propLoc = property.location.toLowerCase().trim();
  if (buyerLoc === propLoc) {
    score += 25;
  } else if (buyerLoc === 'any' || propLoc.includes(buyerLoc) || buyerLoc.includes(propLoc)) {
    score += 12;
  }

  // Property type (20 pts)
  if (buyer.property_type === 'Any') {
    score += 15;
  } else if (
    buyer.property_type.toLowerCase() === property.property_type.toLowerCase()
  ) {
    score += 20;
  }

  // Bedrooms (10 pts)
  if (property.bedrooms >= buyer.bedrooms_min) {
    score += 10;
  } else {
    const diff = buyer.bedrooms_min - property.bedrooms;
    score += Math.max(0, 10 - diff * 5);
  }

  // Bathrooms (10 pts)
  if (property.bathrooms >= buyer.bathrooms_min) {
    score += 10;
  } else {
    const diff = buyer.bathrooms_min - property.bathrooms;
    score += Math.max(0, 10 - diff * 5);
  }

  return Math.min(100, Math.max(0, score));
}

export interface MatchResult {
  buyer: Buyer;
  property: Property;
  score: number;
  projectedCommission: number;
  agentSplit: number;
}

/**
 * Cross-reference all buyers against all properties and return matches
 * sorted by score descending. Only returns matches with score >= threshold.
 */
export function generateMatches(
  buyers: Buyer[],
  properties: Property[],
  threshold = 50,
): MatchResult[] {
  const results: MatchResult[] = [];

  for (const buyer of buyers) {
    for (const property of properties) {
      const score = calculateMatchScore(buyer, property);
      if (score >= threshold) {
        results.push({
          buyer,
          property,
          score,
          projectedCommission: property.price * COMMISSION_RATE,
          agentSplit: property.price * COMMISSION_RATE * AGENT_SPLIT_RATE,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
