// ============================================================
// Wild Wolves CDMX — UUIDv4 Generator & Type Guard
// RFC 4122 compliant UUID v4 with branded type.
// ============================================================

import type { UUIDv4 } from '@/types/sync';

/**
 * Generates a branded UUIDv4 string.
 * Uses crypto.randomUUID() when available, with crypto.getRandomValues fallback.
 */
export function generateUUIDv4(): UUIDv4 {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      try {
        return crypto.randomUUID() as UUIDv4;
      } catch {
        // Fall through to crypto.getRandomValues
      }
    }

    if (typeof crypto.getRandomValues === 'function') {
      try {
        const buffer = new Uint8Array(16);
        crypto.getRandomValues(buffer);
        buffer[6] = (buffer[6] & 0x0f) | 0x40; // Version 4
        buffer[8] = (buffer[8] & 0x3f) | 0x80; // Variant 10xx

        const hex = Array.from(buffer)
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');

        const uuid = `${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20, 32)}`;
        return uuid as UUIDv4;
      } catch {
        // Fall through to Math.random
      }
    }
  }

  // Math.random fallback (e.g. older environments or non-secure web contexts)
  const uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });

  return uuid as UUIDv4;
}

/**
 * Type guard for checking if a string is a valid UUIDv4.
 */
export function isUUIDv4(value: unknown): value is UUIDv4 {
  if (typeof value !== 'string') return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}
