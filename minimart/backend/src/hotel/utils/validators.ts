/**
 * Validation utilities for hotel module
 */

/**
 * Validates Aadhaar number format (12 digits)
 * IMPORTANT: Only validates format, does NOT verify with UIDAI
 */
export function validateAadhaar(aadhaar: string): { valid: boolean; message?: string } {
  if (!aadhaar || typeof aadhaar !== 'string') {
    return { valid: false, message: 'Aadhaar number is required' };
  }

  // Remove spaces and hyphens
  const cleaned = aadhaar.replace(/[\s-]/g, '');

  // Must be exactly 12 digits
  if (!/^\d{12}$/.test(cleaned)) {
    return { valid: false, message: 'Aadhaar number must be exactly 12 digits' };
  }

  return { valid: true };
}

/**
 * Validates phone number (10-13 digits)
 */
export function validatePhone(phone: string): { valid: boolean; message?: string } {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, message: 'Phone number is required' };
  }

  // Remove spaces, hyphens, and plus signs
  const cleaned = phone.replace(/[\s+-]/g, '');

  // Must be 10-13 digits
  if (!/^\d{10,13}$/.test(cleaned)) {
    return { valid: false, message: 'Phone number must be between 10 and 13 digits' };
  }

  return { valid: true };
}

/**
 * Normalizes Aadhaar number (removes spaces/hyphens)
 */
export function normalizeAadhaar(aadhaar: string): string {
  return aadhaar.replace(/[\s-]/g, '');
}

/**
 * Normalizes phone number (removes spaces/hyphens/plus)
 */
export function normalizePhone(phone: string): string {
  return phone.replace(/[\s+-]/g, '');
}

