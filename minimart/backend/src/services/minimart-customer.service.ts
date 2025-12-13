import MiniMartCustomer from '../models/MiniMartCustomer';
import { IMiniMartCustomerDocument, CreateMiniMartCustomerDTO, UpdateMiniMartCustomerDTO } from '../types/minimart.types';
import { validatePhone, normalizePhone } from '../hotel/utils/validators';

export const minimartCustomerService = {
  /**
   * Get all MiniMart customers
   */
  async getAll(): Promise<IMiniMartCustomerDocument[]> {
    return MiniMartCustomer.find().sort({ createdAt: -1 }).lean() as unknown as Promise<IMiniMartCustomerDocument[]>;
  },

  /**
   * Get customer by ID
   */
  async getById(id: string): Promise<IMiniMartCustomerDocument | null> {
    return MiniMartCustomer.findById(id).lean() as unknown as Promise<IMiniMartCustomerDocument | null>;
  },

  /**
   * Get customer by phone
   */
  async getByPhone(phone: string): Promise<IMiniMartCustomerDocument | null> {
    const normalized = normalizePhone(phone);
    return MiniMartCustomer.findOne({ phone: normalized }).lean() as unknown as Promise<IMiniMartCustomerDocument | null>;
  },

  /**
   * Get customer by name (case-insensitive)
   */
  async getByName(name: string): Promise<IMiniMartCustomerDocument | null> {
    const normalizedName = name.trim();
    return MiniMartCustomer.findOne({ 
      fullName: { $regex: new RegExp(`^${normalizedName}$`, 'i') }
    }).lean() as unknown as Promise<IMiniMartCustomerDocument | null>;
  },

  /**
   * Find customer by name or phone (name takes priority)
   */
  async findByNameOrPhone(name: string, phone?: string): Promise<IMiniMartCustomerDocument | null> {
    const normalizedName = name.trim();
    
    // First try by name (primary)
    let customer = await MiniMartCustomer.findOne({ 
      fullName: { $regex: new RegExp(`^${normalizedName}$`, 'i') }
    }).lean();
    
    // If not found and phone provided, try by phone (secondary)
    if (!customer && phone) {
      const normalizedPhone = normalizePhone(phone);
      customer = await MiniMartCustomer.findOne({ phone: normalizedPhone }).lean();
    }
    
    return customer as unknown as IMiniMartCustomerDocument | null;
  },

  /**
   * Create a new MiniMart customer
   */
  async create(data: CreateMiniMartCustomerDTO): Promise<IMiniMartCustomerDocument> {
    // Normalize data
    let normalizedPhone = data.phone;
    
    // Skip validation for temporary POS customer phone numbers
    if (!data.phone.startsWith('TEMP-')) {
      // Validate phone
      const phoneValidation = validatePhone(data.phone);
      if (!phoneValidation.valid) {
        throw new Error(phoneValidation.message);
      }
      normalizedPhone = normalizePhone(data.phone);
    }

    const normalizedData = {
      ...data,
      phone: normalizedPhone,
    };

    // Check for duplicate phone (optional - we allow multiple customers with same phone)
    // But we can still check if needed

    const customer = new MiniMartCustomer(normalizedData);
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
  async update(id: string, data: UpdateMiniMartCustomerDTO): Promise<IMiniMartCustomerDocument | null> {
    const updateData: any = { ...data };

    // Normalize and validate if provided
    if (data.phone) {
      const phoneValidation = validatePhone(data.phone);
      if (!phoneValidation.valid) {
        throw new Error(phoneValidation.message);
      }
      updateData.phone = normalizePhone(data.phone);
    }

    return MiniMartCustomer.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true });
  },

  /**
   * Delete customer by ID
   */
  async delete(id: string): Promise<IMiniMartCustomerDocument | null> {
    return MiniMartCustomer.findByIdAndDelete(id);
  },

  /**
   * Increment order count and update total spent
   */
  async incrementOrder(customerId: string, amount: number): Promise<void> {
    await MiniMartCustomer.findByIdAndUpdate(customerId, {
      $inc: { 
        totalOrders: 1,
        totalSpent: amount,
      },
    });
  },
};

export default minimartCustomerService;
