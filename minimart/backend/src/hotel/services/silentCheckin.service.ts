import SilentCheckinRequest from '../models/SilentCheckinRequest';
import Customer from '../models/Customer';
import Booking from '../models/Booking';
import Room from '../models/Room';
import { CreateSilentCheckinRequestDTO, ApproveSilentCheckinRequestDTO } from '../../types/hotel.types';
import { Types } from 'mongoose';
import customerService from './customer.service';
import bookingService from './booking.service';
import ledgerHelper from '../utils/ledger.helper';
import { validateAadhaar, normalizeAadhaar, normalizePhone } from '../utils/validators';

export const silentCheckinService = {
  /**
   * Generate a token for QR code
   */
  async generateToken(): Promise<{ token: string; url: string }> {
    // Generate a unique token (using timestamp + random)
    const token = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    
    // Get base URL from environment variable
    // In production, set FRONTEND_URL to your hosted frontend URL (e.g., https://yourdomain.com)
    // In development, it defaults to localhost
    const baseUrl = process.env.FRONTEND_URL || 
      (process.env.NODE_ENV === 'production' 
        ? 'https://desizaika.up.railway.app' // Replace with your actual production URL
        : 'http://localhost:5173');
    
    // Ensure URL doesn't have trailing slash
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    const url = `${cleanBaseUrl}/silent-checkin/form?token=${token}`;
    
    return { token, url };
  },

  /**
   * Create a new silent check-in request
   */
  async createRequest(data: CreateSilentCheckinRequestDTO): Promise<any> {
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

    // Calculate check-in and check-out dates
    const checkInDate = data.checkInDate 
      ? (typeof data.checkInDate === 'string' ? new Date(data.checkInDate) : data.checkInDate)
      : new Date();
    
    const checkOutDate = data.checkOutDate
      ? (typeof data.checkOutDate === 'string' ? new Date(data.checkOutDate) : data.checkOutDate)
      : null;

    // Calculate nights
    const nights = checkOutDate 
      ? Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))
      : 1;

    // Use provided price or room's default price
    const pricePerNight = data.pricePerNight || room.pricePerNight;
    const initialRoomTotal = nights * pricePerNight;

    // Create booking
    const booking = new Booking({
      customerId: customer._id,
      roomId: data.roomId,
      checkInDate,
      checkOutDate,
      reasonForVisit: request.reason,
      numberOfGuests: request.noOfGuests,
      idProofType: 'aadhaar',
      idProofNumber: request.aadhaar,
      paymentStatus: 'unpaid',
      totalAmount: initialRoomTotal,
      roomCharges: [],
      miniMartTotal: 0,
      ledger: [],
    });

    const savedBooking = await booking.save();

    // Add initial room charge to ledger
    await ledgerHelper.initializeLedgerWithRoomCharge(savedBooking._id.toString(), initialRoomTotal, nights);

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

