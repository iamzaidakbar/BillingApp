import SilentCheckinRequest from '../models/SilentCheckinRequest';
import Customer from '../models/Customer';
import Booking from '../models/Booking';
import Room from '../models/Room';
import { CreateSilentCheckinRequestDTO, ApproveSilentCheckinRequestDTO } from '../../types/hotel.types';
import { Types } from 'mongoose';
import customerService from './customer.service';
import bookingService from './booking.service';
import { validateAadhaar, normalizeAadhaar, normalizePhone } from '../utils/validators';

export const silentCheckinService = {
  /**
   * Generate a token for QR code
   * Always uses hosted URL - no localhost fallback
   */
  async generateToken(): Promise<{ token: string; url: string }> {
    // Generate a unique token (using timestamp + random)
    const token = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    
    // Always use hosted URL - prioritize FRONTEND_URL env var, fallback to production URL
    const baseUrl = process.env.FRONTEND_URL || 'https://desizaika.up.railway.app';
    
    // Ensure URL doesn't have trailing slash
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    const url = `${cleanBaseUrl}/silent-checkin/form?token=${token}`;
    
    return { token, url };
  },

  /**
   * Create a new silent check-in request
   */
  async createRequest(data: CreateSilentCheckinRequestDTO & { aadhaarImages?: { frontUrl?: string; backUrl?: string } }): Promise<any> {
    // Normalize phone and aadhaar
    const normalizedPhone = normalizePhone(data.phone);
    const normalizedAadhaar = normalizeAadhaar(data.aadhaar);

    const request = new SilentCheckinRequest({
      guestName: data.guestName,
      phone: normalizedPhone,
      aadhaar: normalizedAadhaar,
      address: data.address,
      gender: data.gender,
      noOfGuests: data.noOfGuests,
      reason: data.reason,
      status: 'pending',
      aadhaarImages: data.aadhaarImages,
    });

    return request.save();
  },

  /**
   * Get all pending requests
   */
  async getPendingRequests(): Promise<any[]> {
    return SilentCheckinRequest.find({ status: 'pending' })
      .sort({ createdAt: -1 })
      .lean();
  },

  /**
   * Approve a request and create booking
   */
  async approveRequest(requestId: string, data: ApproveSilentCheckinRequestDTO): Promise<any> {
    const request = await SilentCheckinRequest.findById(requestId);
    if (!request) {
      throw new Error('Request not found');
    }

    if (request.status !== 'pending') {
      throw new Error('Request is not pending');
    }

    // Check if room is available
    const room = await Room.findById(data.roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    // Check if room is already occupied
    const activeBooking = await Booking.findOne({
      roomId: data.roomId,
      checkOutDate: null,
    });

    if (activeBooking) {
      throw new Error('Room is already occupied');
    }

    // Find or create customer
    let customer = await customerService.getByAadhaar(request.aadhaar);
    
    if (!customer) {
      // Create new customer
      customer = await customerService.create({
        fullName: request.guestName,
        phone: request.phone,
        adhaarNumber: request.aadhaar,
        address: request.address,
      });
    }

    // Validate and process expected checkout date
    if (!data.expectedCheckOutAt) {
      throw new Error('Expected check-out date is required');
    }

    const checkInDate = new Date();
    const expectedCheckOutAt = typeof data.expectedCheckOutAt === 'string' 
      ? new Date(data.expectedCheckOutAt) 
      : data.expectedCheckOutAt;

    // Validate expected checkout is after check-in
    if (expectedCheckOutAt <= checkInDate) {
      throw new Error('Expected check-out date must be after check-in date');
    }

    // Calculate intended nights (difference in nights, minimum 1)
    const diffTime = expectedCheckOutAt.getTime() - checkInDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const intendedNights = Math.max(1, diffDays);

    // Create booking WITHOUT initial room charge (charges happen via nightly cron)
    const booking = new Booking({
      customerId: customer._id,
      roomId: data.roomId,
      checkInDate,
      expectedCheckOutAt,
      intendedNights,
      nightsCharged: 0, // No charges at check-in
      reasonForVisit: request.reason,
      numberOfGuests: request.noOfGuests,
      idProofType: 'adhaar',
      idProofNumber: request.aadhaar,
      paymentStatus: 'unpaid',
      totalAmount: 0, // Will be updated by nightly charges
      roomCharges: [],
      miniMartTotal: 0,
      ledger: [],
    });

    const savedBooking = await booking.save();

    // DO NOT add initial room charge - charges happen via nightly cron only

    // Update room status to occupied
    await Room.findByIdAndUpdate(data.roomId, { status: 'occupied' });

    // Mark request as approved
    request.status = 'approved';
    await request.save();

    // Populate and return booking
    return Booking.findById(savedBooking._id)
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean();
  },

  /**
   * Reject a request
   */
  async rejectRequest(requestId: string): Promise<void> {
    const request = await SilentCheckinRequest.findById(requestId);
    if (!request) {
      throw new Error('Request not found');
    }

    request.status = 'rejected';
    await request.save();
  },
};

export default silentCheckinService;

