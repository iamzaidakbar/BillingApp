/**
 * Utility helper functions
 */

/**
 * Normalize customer/booking ID to string
 * Handles both string IDs and populated objects with _id
 */
export function normalizeId(
  id: string | { _id: string | { toString(): string } } | undefined
): string | undefined {
  if (!id) return undefined;
  if (typeof id === 'string') return id;
  const idValue = id._id;
  if (typeof idValue === 'string') return idValue;
  return idValue?.toString() || undefined;
}

/**
 * Format currency amount
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format date consistently
 */
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format date and time consistently
 */
export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Validate phone number (10-13 digits)
 */
export function validatePhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 13;
}

/**
 * Validate Aadhaar number (12 digits)
 */
export function validateAadhaar(aadhaar: string): boolean {
  const cleaned = aadhaar.replace(/\D/g, '');
  return cleaned.length === 12;
}
