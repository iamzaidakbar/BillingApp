/**
 * Check-in form validation
 * Contains all validation logic for the hotel check-in process
 * 
 * Usage:
 * ```typescript
 * import { validateCheckInForm, CheckInFormData, CheckInValidationContext } from '../../utils/validations/checkIn';
 * 
 * const validationContext: CheckInValidationContext = {
 *   useExistingCustomer: true,
 *   selectedRooms: [...],
 *   maxDiscountAllowed: 500
 * };
 * 
 * const validation = validateCheckInForm(formData, validationContext);
 * if (!validation.isValid) {
 *   showToast.error(validation.error);
 *   return;
 * }
 * ```
 * 
 * To add new validations:
 * 1. Add a new validation function (e.g., validateNewField)
 * 2. Call it in validateCheckInForm before returning success
 * 3. Return ValidationResult with isValid and optional error message
 */

import {
  validatePhone,
  validateEmail,
  validateName,
  validateAddress,
  validateNumberRange,
  validateDateAfter,
  validateDateMaxFuture,
  validateRequired,
  ValidationResult,
} from './common';
import { IdProofType } from '../../types/hotel';

export interface CheckInFormData {
  customerId?: string;
  customerData?: {
    fullName?: string;
    phone?: string;
    email?: string;
    address?: string;
  };
  roomIds?: string[];
  roomId?: string;
  expectedCheckOutAt: string;
  reasonForVisit?: string;
  numberOfGuests: number;
  idProofType: IdProofType;
  idProofNumber: string;
  discount?: number;
}

export interface CheckInValidationContext {
  useExistingCustomer: boolean;
  selectedRooms: Array<{ pricePerNight: number }>;
  maxDiscountAllowed: number;
}

/**
 * Validates customer selection (for existing customer)
 */
export const validateCustomerSelection = (
  customerId: string | undefined
): ValidationResult => {
  if (!customerId) {
    return { isValid: false, error: 'Please select a customer' };
  }
  return { isValid: true };
};

/**
 * Validates new customer data
 */
export const validateNewCustomer = (
  customerData: CheckInFormData['customerData']
): ValidationResult => {
  if (!customerData) {
    return { isValid: false, error: 'Customer data is required' };
  }

  // Validate full name
  const nameValidation = validateName(customerData.fullName, 'Customer full name');
  if (!nameValidation.isValid) {
    return nameValidation;
  }

  // Validate phone
  const phoneValidation = validatePhone(customerData.phone);
  if (!phoneValidation.isValid) {
    return phoneValidation;
  }

  // Validate email (optional)
  const emailValidation = validateEmail(customerData.email);
  if (!emailValidation.isValid) {
    return emailValidation;
  }

  // Validate address
  const addressValidation = validateAddress(customerData.address);
  if (!addressValidation.isValid) {
    return addressValidation;
  }

  return { isValid: true };
};

/**
 * Validates room selection
 */
export const validateRoomSelection = (
  roomIds: string[],
  roomId?: string
): ValidationResult => {
  const finalRoomIds = roomIds && roomIds.length > 0 ? roomIds : roomId ? [roomId] : [];

  if (finalRoomIds.length === 0) {
    return { isValid: false, error: 'Please select at least one room' };
  }

  return { isValid: true };
};

/**
 * Validates number of guests
 */
export const validateNumberOfGuests = (
  numberOfGuests: number | undefined
): ValidationResult => {
  return validateNumberRange(numberOfGuests, 'Number of guests', 1, 20, true);
};

/**
 * Validates ID proof number based on type
 */
export const validateIdProof = (
  idProofType: IdProofType,
  idProofNumber: string | undefined
): ValidationResult => {
  const requiredValidation = validateRequired(idProofNumber, 'ID proof number');
  if (!requiredValidation.isValid) {
    return requiredValidation;
  }

  const trimmedNumber = idProofNumber!.trim();

  switch (idProofType) {
    case 'adhaar': {
      const aadhaarRegex = /^\d{12}$/;
      if (!aadhaarRegex.test(trimmedNumber)) {
        return { isValid: false, error: 'Aadhaar number must be exactly 12 digits' };
      }
      break;
    }
    case 'voter': {
      if (trimmedNumber.length < 5) {
        return { isValid: false, error: 'Voter ID number must be at least 5 characters long' };
      }
      break;
    }
    case 'license': {
      if (trimmedNumber.length < 5) {
        return { isValid: false, error: 'Driving License number must be at least 5 characters long' };
      }
      break;
    }
    default:
      return { isValid: false, error: 'Invalid ID proof type' };
  }

  return { isValid: true };
};

/**
 * Validates checkout date
 */
export const validateCheckoutDate = (
  expectedCheckOutAt: string | undefined
): ValidationResult => {
  if (!expectedCheckOutAt) {
    return { isValid: false, error: 'Expected check-out date is required' };
  }

  const checkOutDate = new Date(expectedCheckOutAt);
  const checkInDate = new Date();

  // Validate date is valid
  if (isNaN(checkOutDate.getTime())) {
    return { isValid: false, error: 'Invalid check-out date' };
  }

  // Validate date is after check-in
  const dateAfterValidation = validateDateAfter(checkOutDate, checkInDate, 'Expected check-out date');
  if (!dateAfterValidation.isValid) {
    return dateAfterValidation;
  }

  // Validate date is not too far in future
  const maxFutureValidation = validateDateMaxFuture(checkOutDate, 1, 'Check-out date');
  if (!maxFutureValidation.isValid) {
    return maxFutureValidation;
  }

  return { isValid: true };
};

/**
 * Validates discount
 */
export const validateDiscount = (
  discount: number | undefined,
  context: CheckInValidationContext
): ValidationResult => {
  // Discount is optional, but if provided must be valid
  if (!discount || discount === 0) {
    return { isValid: true };
  }

  // Must have rooms selected
  if (context.selectedRooms.length === 0) {
    return { isValid: false, error: 'Please select at least one room before applying discount' };
  }

  // Cannot be negative
  if (discount < 0) {
    return { isValid: false, error: 'Discount cannot be negative' };
  }

  // Must be a whole number
  if (!Number.isInteger(discount)) {
    return { isValid: false, error: 'Discount must be a whole number' };
  }

  // Cannot exceed maximum allowed
  if (discount > context.maxDiscountAllowed) {
    return {
      isValid: false,
      error: `Discount cannot exceed ₹${context.maxDiscountAllowed.toLocaleString()} (minimum room price per night)`,
    };
  }

  return { isValid: true };
};

/**
 * Validates the entire check-in form
 * Returns the first validation error found, or null if all validations pass
 */
export const validateCheckInForm = (
  formData: CheckInFormData,
  context: CheckInValidationContext
): ValidationResult => {
  // Validate customer
  if (context.useExistingCustomer) {
    const customerValidation = validateCustomerSelection(formData.customerId);
    if (!customerValidation.isValid) {
      return customerValidation;
    }
  } else {
    const customerValidation = validateNewCustomer(formData.customerData);
    if (!customerValidation.isValid) {
      return customerValidation;
    }
  }

  // Validate room selection
  const roomIds = formData.roomIds && formData.roomIds.length > 0
    ? formData.roomIds
    : formData.roomId
    ? [formData.roomId]
    : [];
  const roomValidation = validateRoomSelection(roomIds, formData.roomId);
  if (!roomValidation.isValid) {
    return roomValidation;
  }

  // Validate number of guests
  const guestsValidation = validateNumberOfGuests(formData.numberOfGuests);
  if (!guestsValidation.isValid) {
    return guestsValidation;
  }

  // Validate ID proof
  const idProofValidation = validateIdProof(formData.idProofType, formData.idProofNumber);
  if (!idProofValidation.isValid) {
    return idProofValidation;
  }

  // Validate checkout date
  const checkoutValidation = validateCheckoutDate(formData.expectedCheckOutAt);
  if (!checkoutValidation.isValid) {
    return checkoutValidation;
  }

  // Validate discount
  const discountValidation = validateDiscount(formData.discount, context);
  if (!discountValidation.isValid) {
    return discountValidation;
  }

  return { isValid: true };
};
