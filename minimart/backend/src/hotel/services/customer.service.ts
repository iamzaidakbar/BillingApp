import Customer from '../models/Customer';
import { ICustomerDocument, CreateCustomerDTO, UpdateCustomerDTO } from '../../types/hotel.types';
import { validateAadhaar, validatePhone, normalizeAadhaar, normalizePhone } from '../utils/validators';

export const customerService = {
  /**
   * Get all customers
   */
  async getAll(): Promise<ICustomerDocument[]> {
    return Customer.find().sort({ createdAt: -1 }).lean() as unknown as Promise<ICustomerDocument[]>;
  },

  /**
   * Get customer by ID
   */
  async getById(id: string): Promise<ICustomerDocument | null> {
    return Customer.findById(id).lean() as unknown as Promise<ICustomerDocument | null>;
  },

  /**
   * Get customer by Aadhaar number
   */
  async getByAadhaar(aadhaar: string): Promise<ICustomerDocument | null> {
    const normalized = normalizeAadhaar(aadhaar);
    return Customer.findOne({ adhaarNumber: normalized }).lean() as unknown as Promise<ICustomerDocument | null>;
  },

  /**
   * Get customer by phone
   */
  async getByPhone(phone: string): Promise<ICustomerDocument | null> {
    const normalized = normalizePhone(phone);
    return Customer.findOne({ phone: normalized }).lean() as unknown as Promise<ICustomerDocument | null>;
  },

  /**
   * Create a new customer
   */
  async create(data: CreateCustomerDTO): Promise<ICustomerDocument> {
    // Validate Aadhaar
    const aadhaarValidation = validateAadhaar(data.adhaarNumber);
    if (!aadhaarValidation.valid) {
      throw new Error(aadhaarValidation.message);
    }

    // Validate phone
    const phoneValidation = validatePhone(data.phone);
    if (!phoneValidation.valid) {
      throw new Error(phoneValidation.message);
    }

    // Normalize data
    const normalizedData = {
      ...data,
      adhaarNumber: normalizeAadhaar(data.adhaarNumber),
      phone: normalizePhone(data.phone),
    };

    // Check for duplicate Aadhaar
    const existing = await Customer.findOne({ adhaarNumber: normalizedData.adhaarNumber });
    if (existing) {
      throw new Error('Customer with this Aadhaar number already exists');
    }

    const customer = new Customer(normalizedData);
    return customer.save();
  },

  /**
   * Update customer by ID
   */
  async update(id: string, data: UpdateCustomerDTO): Promise<ICustomerDocument | null> {
    const updateData: any = { ...data };

    // Normalize and validate if provided
    if (data.adhaarNumber) {
      const aadhaarValidation = validateAadhaar(data.adhaarNumber);
      if (!aadhaarValidation.valid) {
        throw new Error(aadhaarValidation.message);
      }
      updateData.adhaarNumber = normalizeAadhaar(data.adhaarNumber);
    }

    if (data.phone) {
      const phoneValidation = validatePhone(data.phone);
      if (!phoneValidation.valid) {
        throw new Error(phoneValidation.message);
      }
      updateData.phone = normalizePhone(data.phone);
    }

    return Customer.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true });
  },

  /**
   * Delete customer by ID
   */
  async delete(id: string): Promise<ICustomerDocument | null> {
    return Customer.findByIdAndDelete(id);
  },
};

export default customerService;

