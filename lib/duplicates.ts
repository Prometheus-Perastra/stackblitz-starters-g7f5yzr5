import { Property, Buyer } from './types';

/**
 * Normalize a string for hashing: lowercase, trim, collapse whitespace, remove punctuation.
 */
function normalize(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s]/g, '');
}

/**
 * Generate a deterministic hash for a property based on its key attributes.
 * Two properties with the same address + price + type are considered duplicates.
 */
export function propertyHash(p: {
  address: string;
  price: number;
  property_type: string;
  location: string;
}): string {
  const key = `${normalize(p.address)}|${Math.round(p.price)}|${normalize(p.property_type)}|${normalize(p.location)}`;
  return simpleHash(key);
}

/**
 * Generate a deterministic hash for a buyer based on email + name.
 * Two buyers with the same email are considered duplicates.
 */
export function buyerHash(b: { email: string; name: string }): string {
  const key = `${normalize(b.email)}|${normalize(b.name)}`;
  return simpleHash(key);
}

/**
 * Simple deterministic string hash (djb2 algorithm). Not crypto-grade — just for
 * duplicate detection. Returns a hex string.
 */
function simpleHash(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

export interface DuplicateResult {
  isDuplicate: boolean;
  existing?: Property | Buyer;
  similarity: 'exact' | 'likely' | 'none';
}

/**
 * Check if a property is a duplicate of an existing one.
 * Exact match: same source_hash or same address+price+type.
 * Likely match: same address (different price) or same source_url.
 */
export function checkPropertyDuplicate(
  candidate: { address: string; price: number; property_type: string; location: string; source_url?: string | null },
  existing: Property[],
): DuplicateResult {
  const candHash = propertyHash(candidate);

  // Check by hash first
  const hashMatch = existing.find((p) => p.source_hash === candHash);
  if (hashMatch) {
    return { isDuplicate: true, existing: hashMatch, similarity: 'exact' };
  }

  // Check by source URL
  if (candidate.source_url) {
    const urlMatch = existing.find(
      (p) => p.source_url && p.source_url.toLowerCase() === candidate.source_url!.toLowerCase(),
    );
    if (urlMatch) {
      return { isDuplicate: true, existing: urlMatch, similarity: 'exact' };
    }
  }

  // Check by address only (likely duplicate — same property, different price)
  const normCandAddr = normalize(candidate.address);
  const addrMatch = existing.find((p) => normalize(p.address) === normCandAddr);
  if (addrMatch) {
    return { isDuplicate: true, existing: addrMatch, similarity: 'likely' };
  }

  return { isDuplicate: false, similarity: 'none' };
}

/**
 * Check if a buyer is a duplicate of an existing one.
 * Exact match: same source_hash or same email.
 */
export function checkBuyerDuplicate(
  candidate: { email: string; name: string },
  existing: Buyer[],
): DuplicateResult {
  const candHash = buyerHash(candidate);

  const hashMatch = existing.find((b) => b.source_hash === candHash);
  if (hashMatch) {
    return { isDuplicate: true, existing: hashMatch, similarity: 'exact' };
  }

  const emailMatch = existing.find(
    (b) => b.email.toLowerCase().trim() === candidate.email.toLowerCase().trim(),
  );
  if (emailMatch) {
    return { isDuplicate: true, existing: emailMatch, similarity: 'exact' };
  }

  return { isDuplicate: false, similarity: 'none' };
}
