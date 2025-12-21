/**
 * Common validation utilities
 * Reusable validation functions for forms across the application
 * 
 * All validation functions return a ValidationResult object:
 * ```typescript
 * {
 *   isValid: boolean;
 *   error?: string; // Error message if validation fails
 * }
 * ```
 * 
 * To add new common validations:
 * 1. Create a function that accepts the value to validate
 * 2. Return ValidationResult with isValid and optional error
 * 3. Export the function
 * 4. Use in page-specific validation files
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates a phone number (Indian format)
 * Accepts 10-digit numbers, optionally prefixed with +91
 */
export const validatePhone = (phone: string | undefined): ValidationResult => {
  if (!phone || !phone.trim()) {
    return { isValid: false, error: 'Phone number is required' };
  }

  const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
  const cleanPhone = phone.trim().replace(/\s+/g, '');

  if (!phoneRegex.test(cleanPhone)) {
    return { isValid: false, error: 'Please enter a valid 10-digit phone number' };
  }

  return { isValid: true };
};

/**
 * Validates an email address format
 * Returns valid if email is empty (optional field)
 */
export const validateEmail = (email: string | undefined): ValidationResult => {
  if (!email || !email.trim()) {
    return { isValid: true }; // Email is optional
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return { isValid: false, error: 'Please enter a valid email address' };
  }

  return { isValid: true };
};

/**
 * Validates a name field
 */
export const validateName = (
  name: string | undefined,
  fieldName: string = 'Name',
  minLength: number = 2,
  maxLength: number = 100
): ValidationResult => {
  if (!name || !name.trim()) {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const trimmedName = name.trim();

  if (trimmedName.length < minLength) {
    return { isValid: false, error: `${fieldName} must be at least ${minLength} characters long` };
  }

  if (trimmedName.length > maxLength) {
    return { isValid: false, error: `${fieldName} must be less than ${maxLength} characters` };
  }

  return { isValid: true };
};

/**
 * Validates an address field
 */
export const validateAddress = (
  address: string | undefined,
  minLength: number = 5,
  maxLength: number = 200
): ValidationResult => {
  if (!address || !address.trim()) {
    return { isValid: false, error: 'Address is required' };
  }

  const trimmedAddress = address.trim();

  if (trimmedAddress.length < minLength) {
    return { isValid: false, error: `Address must be at least ${minLength} characters long` };
  }

  if (trimmedAddress.length > maxLength) {
    return { isValid: false, error: `Address must be less than ${maxLength} characters` };
  }

  return { isValid: true };
};

/**
 * Validates a number is within a range
 */
export const validateNumberRange = (
  value: number | undefined,
  fieldName: string,
  min: number,
  max: number,
  mustBeInteger: boolean = false
): ValidationResult => {
  if (value === undefined || value === null) {
    return { isValid: false, error: `${fieldName} is required` };
  }

  if (mustBeInteger && !Number.isInteger(value)) {
    return { isValid: false, error: `${fieldName} must be a whole number` };
  }

  if (value < min) {
    return { isValid: false, error: `${fieldName} must be at least ${min}` };
  }

  if (value > max) {
    return { isValid: false, error: `${fieldName} cannot exceed ${max}` };
  }

  return { isValid: true };
};

/**
 * Validates a date is after another date
 */
export const validateDateAfter = (
  date: Date | string | undefined,
  afterDate: Date | string,
  fieldName: string = 'Date'
): ValidationResult => {
  if (!date) {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const afterDateObj = typeof afterDate === 'string' ? new Date(afterDate) : afterDate;

  if (isNaN(dateObj.getTime())) {
    return { isValid: false, error: `Invalid ${fieldName.toLowerCase()}` };
  }

  if (dateObj <= afterDateObj) {
    return { isValid: false, error: `${fieldName} must be after ${afterDateObj.toLocaleDateString()}` };
  }

  return { isValid: true };
};

/**
 * Validates a date is within a maximum future range
 */
export const validateDateMaxFuture = (
  date: Date | string | undefined,
  maxYears: number,
  fieldName: string = 'Date'
): ValidationResult => {
  if (!date) {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const dateObj = typeof date === 'string' ? new Date(date) : date;

  if (isNaN(dateObj.getTime())) {
    return { isValid: false, error: `Invalid ${fieldName.toLowerCase()}` };
  }

  const maxFutureDate = new Date();
  maxFutureDate.setFullYear(maxFutureDate.getFullYear() + maxYears);

  if (dateObj > maxFutureDate) {
    return { isValid: false, error: `${fieldName} cannot be more than ${maxYears} year${maxYears !== 1 ? 's' : ''} in the future` };
  }

  return { isValid: true };
};

/**
 * Validates a non-empty string
 */
export const validateRequired = (
  value: string | undefined,
  fieldName: string
): ValidationResult => {
  if (!value || !value.trim()) {
    return { isValid: false, error: `${fieldName} is required` };
  }

  return { isValid: true };
};
