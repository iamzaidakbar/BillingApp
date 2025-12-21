/**
 * Validation utilities
 * 
 * This module provides reusable validation functions for forms across the application.
 * 
 * Structure:
 * - common.ts: Generic validation functions (phone, email, name, etc.)
 * - checkIn.ts: Check-in specific validations
 * 
 * To add new validations:
 * 1. Add common validation functions to common.ts if they're reusable
 * 2. Create a new file (e.g., checkout.ts) for page-specific validations
 * 3. Export validation functions and types from the new file
 * 4. Import and use in your component
 * 
 * Example:
 * ```typescript
 * import { validateCheckInForm } from '../../utils/validations/checkIn';
 * 
 * const validation = validateCheckInForm(formData, context);
 * if (!validation.isValid) {
 *   showToast.error(validation.error);
 *   return;
 * }
 * ```
 */

export * from './common';
export * from './checkIn';
