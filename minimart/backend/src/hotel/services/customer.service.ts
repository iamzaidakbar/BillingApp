import { Types } from 'mongoose';
import Customer from '../models/Customer';
import Booking from '../models/Booking';
import { ICustomerDocument, CreateCustomerDTO, UpdateCustomerDTO } from '../../types/hotel.types';
import { validateAadhaar, validatePhone, normalizeAadhaar, normalizePhone } from '../utils/validators';

export const customerService = {
  /**
   * Get all customers (paginated)
   */
  async getAllPaginated(options: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: ICustomerDocument[];
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  }> {
    const { search, page = 1, limit = 25 } = options;
    const skip = (page - 1) * limit;

    const query: any = {};

    // Search filter - will be applied after fetching
    let searchRegex: RegExp | null = null;
    if (search && search.trim()) {
      searchRegex = new RegExp(search.trim(), 'i');
    }

    // Get total count first
    const totalCount = await Customer.countDocuments(query);

    // Fetch customers with pagination
    let customers = await Customer.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean() as unknown as ICustomerDocument[];

    // Apply search filter
    if (searchRegex) {
      customers = customers.filter((customer: any) => {
        const fullName = customer.fullName?.toLowerCase() || '';
        const phone = customer.phone?.toLowerCase() || '';
        const email = customer.email?.toLowerCase() || '';
        const adhaarNumber = customer.adhaarNumber?.toLowerCase() || '';
        const searchLower = search!.toLowerCase();

        return (
          fullName.includes(searchLower) ||
          phone.includes(searchLower) ||
          email.includes(searchLower) ||
          adhaarNumber.includes(searchLower)
        );
      });
    }

    // Recalculate totalCount if search was applied
    const finalTotalCount = searchRegex ? customers.length : totalCount;

    return {
      data: customers,
      page,
      limit,
      totalCount: finalTotalCount,
      totalPages: Math.ceil(finalTotalCount / limit) || 1,
    };
  },

  /**
   * Get all customers
   * @deprecated Use getAllPaginated instead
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
   * Get customer by name (case-insensitive, primary search method)
   */
  async getByName(name: string): Promise<ICustomerDocument | null> {
    const normalizedName = name.trim();
    return Customer.findOne({ 
      fullName: { $regex: new RegExp(`^${normalizedName}$`, 'i') }
    }).lean() as unknown as Promise<ICustomerDocument | null>;
  },

  /**
   * Find customer by name or phone (name takes priority)
   */
  async findByNameOrPhone(name: string, phone?: string): Promise<ICustomerDocument | null> {
    const normalizedName = name.trim();
    
    // First try by name (primary)
    let customer = await Customer.findOne({ 
      fullName: { $regex: new RegExp(`^${normalizedName}$`, 'i') }
    }).lean();
    
    // If not found and phone provided, try by phone (secondary)
    if (!customer && phone) {
      const normalizedPhone = normalizePhone(phone);
      customer = await Customer.findOne({ phone: normalizedPhone }).lean();
    }
    
    return customer as unknown as ICustomerDocument | null;
  },

  /**
   * Create a new customer
   */
  async create(data: CreateCustomerDTO, createdBy?: string): Promise<ICustomerDocument> {
    // Validate phone
    const phoneValidation = validatePhone(data.phone);
    if (!phoneValidation.valid) {
      throw new Error(phoneValidation.message);
    }

    // Normalize data
    const normalizedData: any = {
      ...data,
      phone: normalizePhone(data.phone),
    };

    // Validate and normalize Aadhaar only if provided (now optional)
    if (data.adhaarNumber) {
      const aadhaarValidation = validateAadhaar(data.adhaarNumber);
      if (!aadhaarValidation.valid) {
        throw new Error(aadhaarValidation.message);
      }
      normalizedData.adhaarNumber = normalizeAadhaar(data.adhaarNumber);

      // Check for duplicate Aadhaar (double-check to prevent race conditions)
      const existing = await Customer.findOne({ adhaarNumber: normalizedData.adhaarNumber });
      if (existing) {
        // Return existing customer instead of throwing error (idempotent behavior)
        return existing as ICustomerDocument;
      }
    }

    const customer = new Customer({
      ...normalizedData,
      createdBy: createdBy ? new Types.ObjectId(createdBy) : undefined,
    });
    const savedCustomer = await customer.save();
    
    // Verify customer was saved
    if (!savedCustomer || !savedCustomer._id) {
      throw new Error('Failed to save customer to database');
    }
    
    return savedCustomer;
  },

  /**
   * Update customer by ID
   */
  async update(id: string, data: UpdateCustomerDTO, updatedBy?: string): Promise<ICustomerDocument | null> {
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

    if (updatedBy) {
      updateData.updatedBy = new Types.ObjectId(updatedBy);
    }

    return Customer.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true });
  },

  /**
   * Delete customer by ID
   */
  async delete(id: string): Promise<ICustomerDocument | null> {
    return Customer.findByIdAndDelete(id);
  },

  /**
   * Update customer's totalSpent based on all completed bookings
   */
  async updateTotalSpent(customerId: string): Promise<void> {
    // Find all completed bookings for this customer
    const completedBookings = await Booking.find({
      customerId,
      checkOutDate: { $exists: true, $ne: null },
    }).lean();

    // Calculate total spent from all completed bookings
    const totalSpent = completedBookings.reduce((sum, booking: any) => {
      return sum + (booking.totalAmount || 0);
    }, 0);

    // Get customer to check if customerData exists
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return;
    }

    // Initialize customerData if it doesn't exist
    if (!customer.customerData) {
      customer.customerData = {
        ratings: [],
        stays: 0,
        totalSpent: 0,
      };
    }

    // Update customer's totalSpent
    customer.customerData.totalSpent = totalSpent;
    await customer.save();
  },

  /**
   * Backfill totalSpent for all customers (useful for fixing existing data)
   */
  async backfillTotalSpentForAllCustomers(): Promise<{ updated: number; errors: number }> {
    const customers = await Customer.find().lean();
    let updated = 0;
    let errors = 0;

    for (const customer of customers) {
      try {
        await this.updateTotalSpent(customer._id.toString());
        updated++;
      } catch (error) {
        console.error(`Error updating totalSpent for customer ${customer._id}:`, error);
        errors++;
      }
    }

    return { updated, errors };
  },
};

export default customerService;

