import Booking from '../models/Booking';
import Room from '../models/Room';
import Customer from '../models/Customer';
import HotelStayReport from '../models/HotelStayReport';
import HotelPayment from '../models/HotelPayment';
import { IBookingDocument, CheckInDTO, CheckOutDTO } from '../../types/hotel.types';
import { Types } from 'mongoose';
import customerService from './customer.service';
import createNotification from '../../utils/createNotification';
import { getRoomIds } from '../utils/bookingHelpers';

export const bookingService = {
  /**
   * Get all bookings with calculated totals (paginated)
   * @param options - Pagination and filter options
   */
  async getAllPaginated(options: {
    status?: string;
    search?: string;
    from?: Date;
    to?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    data: IBookingDocument[];
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  }> {
    const { status, search, from, to, page = 1, limit = 25 } = options;
    const skip = (page - 1) * limit;

    const query: any = {};
    
    // Status filter
    if (status && ['ACTIVE', 'CHECKED_OUT', 'CANCELLED'].includes(status)) {
      if (status === 'CANCELLED') {
        query.$or = [
          { status: 'CANCELLED' },
          { cancelledAt: { $ne: null } }
        ];
      } else if (status === 'CHECKED_OUT') {
        query.$or = [
          { status: 'CHECKED_OUT' },
          { checkOutDate: { $ne: null }, cancelledAt: null }
        ];
      } else if (status === 'ACTIVE') {
        query.$or = [
          { status: 'ACTIVE', cancelledAt: null, checkOutDate: null },
          { status: { $exists: false }, cancelledAt: null, checkOutDate: null }
        ];
      }
    }

    // Date range filter
    if (from || to) {
      query.checkInDate = {};
      if (from) {
        query.checkInDate.$gte = from;
      }
      if (to) {
        query.checkInDate.$lte = to;
      }
    }

    // Search filter - will be applied after population
    let searchRegex: RegExp | null = null;
    if (search && search.trim()) {
      searchRegex = new RegExp(search.trim(), 'i');
    }

    // Get total count first
    const totalCount = await Booking.countDocuments(query);

    // Fetch bookings with pagination
    let bookings = await Booking.find(query)
      .populate({
        path: 'customerId',
        select: 'fullName phone email adhaarNumber',
        model: 'Customer',
      })
      .populate({
        path: 'roomId',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .populate({
        path: 'roomIds',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean() as unknown as (IBookingDocument & { roomId: any; roomIds?: any[]; customerId: any })[];

    // Apply search filter after population (client-side filtering for now)
    if (searchRegex) {
      bookings = bookings.filter((booking: any) => {
        const customer = booking.customerId;
        const customerName = customer?.fullName?.toLowerCase() || '';
        const bookingId = booking._id.toString().toLowerCase();
        const searchLower = search!.toLowerCase();

        // Check room numbers
        const roomNumbers: string[] = [];
        if (booking.roomId?.roomNumber) {
          roomNumbers.push(booking.roomId.roomNumber.toLowerCase());
        }
        if (Array.isArray(booking.roomIds)) {
          booking.roomIds.forEach((r: any) => {
            if (r?.roomNumber) {
              roomNumbers.push(r.roomNumber.toLowerCase());
            }
          });
        }

        return (
          customerName.includes(searchLower) ||
          bookingId.includes(searchLower) ||
          roomNumbers.some((rn) => rn.includes(searchLower))
        );
      });
    }

    // Get all payment totals for these bookings
    const bookingIds = bookings.map((b: any) => b._id);
    const payments = await HotelPayment.find({ bookingId: { $in: bookingIds } }).lean();
    const paymentMap = new Map<string, number>();
    payments.forEach((payment: any) => {
      const bookingId = payment.bookingId.toString();
      paymentMap.set(bookingId, (paymentMap.get(bookingId) || 0) + payment.amount);
    });

    // Calculate totals for each booking
    const mappedBookings = bookings.map((booking: any) => {
      const checkInDate = new Date(booking.checkInDate);
      const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
      const diffTime = checkOutDate.getTime() - checkInDate.getTime();
      const nights = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const posCharges = booking.posCharges || 0;
      const grandTotal = roomTotal + posCharges;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      // Derive status for old bookings that don't have it
      let derivedStatus = booking.status;
      if (!derivedStatus) {
        if (booking.cancelledAt) {
          derivedStatus = 'CANCELLED';
        } else if (booking.checkOutDate) {
          derivedStatus = 'CHECKED_OUT';
        } else {
          derivedStatus = 'ACTIVE';
        }
      }

      return {
        ...booking,
        status: derivedStatus,
        customerId: booking.customerId,
        roomId: booking.roomId,
        roomIds: booking.roomIds,
        _calculatedTotals: {
          roomTotal,
          posCharges,
          grandTotal,
          nights,
          totalPaid,
        },
      } as any;
    });

    // Recalculate totalCount if search was applied (since we filtered client-side)
    const finalTotalCount = searchRegex ? mappedBookings.length : totalCount;

    return {
      data: mappedBookings,
      page,
      limit,
      totalCount: finalTotalCount,
      totalPages: Math.ceil(finalTotalCount / limit) || 1,
    };
  },

  /**
   * Get all bookings with calculated totals
   * @param status - Optional status filter (ACTIVE, CHECKED_OUT, CANCELLED)
   * @deprecated Use getAllPaginated instead
   */
  async getAll(status?: string): Promise<IBookingDocument[]> {
    const query: any = {};
    if (status && ['ACTIVE', 'CHECKED_OUT', 'CANCELLED'].includes(status)) {
      // For old bookings without status field, derive from cancelledAt and checkOutDate
      if (status === 'CANCELLED') {
        query.$or = [
          { status: 'CANCELLED' },
          { cancelledAt: { $ne: null } }
        ];
      } else if (status === 'CHECKED_OUT') {
        query.$or = [
          { status: 'CHECKED_OUT' },
          { checkOutDate: { $ne: null }, cancelledAt: null }
        ];
      } else if (status === 'ACTIVE') {
        query.$or = [
          { status: 'ACTIVE', cancelledAt: null, checkOutDate: null },
          { status: { $exists: false }, cancelledAt: null, checkOutDate: null }
        ];
      }
    }
    const bookings = await Booking.find(query)
      .populate({
        path: 'customerId',
        select: 'fullName phone email adhaarNumber',
        model: 'Customer',
      })
      .populate({
        path: 'roomId',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .populate({
        path: 'roomIds',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .sort({ createdAt: -1 })
      .lean() as unknown as (IBookingDocument & { roomId: any; roomIds?: any[]; customerId: any })[];

    // Get all payment totals for these bookings
    const bookingIds = bookings.map((b: any) => b._id);
    const payments = await HotelPayment.find({ bookingId: { $in: bookingIds } }).lean();
    const paymentMap = new Map<string, number>();
    payments.forEach((payment: any) => {
      const bookingId = payment.bookingId.toString();
      paymentMap.set(bookingId, (paymentMap.get(bookingId) || 0) + payment.amount);
    });

    // Calculate totals for each booking
    return bookings.map((booking: any) => {
      const checkInDate = new Date(booking.checkInDate);
      const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
      const diffTime = checkOutDate.getTime() - checkInDate.getTime();
      const nights = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const posCharges = booking.posCharges || 0;
      const grandTotal = roomTotal + posCharges;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      // Derive status for old bookings that don't have it
      let derivedStatus = booking.status;
      if (!derivedStatus) {
        if (booking.cancelledAt) {
          derivedStatus = 'CANCELLED';
        } else if (booking.checkOutDate) {
          derivedStatus = 'CHECKED_OUT';
        } else {
          derivedStatus = 'ACTIVE';
        }
      }

      // Explicitly preserve populated references to avoid them being stripped by lean()
      return {
        ...booking,
        status: derivedStatus, // Ensure status is always set
        customerId: booking.customerId,
        roomId: booking.roomId,
        roomIds: booking.roomIds,
        _calculatedTotals: {
          roomTotal,
          posCharges,
          grandTotal,
          nights,
          totalPaid,
        },
      } as any;
    });
  },

  /**
   * Get booking by ID
   */
  async getById(id: string): Promise<IBookingDocument | null> {
    return Booking.findById(id)
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .populate('roomIds', 'roomNumber type pricePerNight')
      .lean() as unknown as Promise<IBookingDocument | null>;
  },

  /**
   * Get active bookings (no checkOutDate) with calculated totals
   */
  async getActive(): Promise<IBookingDocument[]> {
    const bookings = await Booking.find({ 
      $or: [
        { status: 'ACTIVE', cancelledAt: null, checkOutDate: null },
        { status: { $exists: false }, cancelledAt: null, checkOutDate: null }
      ]
    })
      .populate({
        path: 'customerId',
        select: 'fullName phone email adhaarNumber',
        model: 'Customer',
      })
      .populate({
        path: 'roomId',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .populate({
        path: 'roomIds',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .sort({ checkInDate: -1 })
      .lean() as unknown as (IBookingDocument & { roomId: any; roomIds?: any[]; customerId: any })[];

    // Get all payment totals for these bookings
    const bookingIds = bookings.map((b: any) => b._id);
    const payments = await HotelPayment.find({ bookingId: { $in: bookingIds } }).lean();
    const paymentMap = new Map<string, number>();
    payments.forEach((payment: any) => {
      const bookingId = payment.bookingId.toString();
      paymentMap.set(bookingId, (paymentMap.get(bookingId) || 0) + payment.amount);
    });

    // Calculate totals for each booking
    return bookings.map((booking: any) => {
      const checkInDate = new Date(booking.checkInDate);
      const now = new Date();
      const diffTime = now.getTime() - checkInDate.getTime();
      const nights = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const posCharges = booking.posCharges || 0;
      const grandTotal = roomTotal + posCharges;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      // Derive status for old bookings that don't have it
      let derivedStatus = booking.status;
      if (!derivedStatus) {
        if (booking.cancelledAt) {
          derivedStatus = 'CANCELLED';
        } else if (booking.checkOutDate) {
          derivedStatus = 'CHECKED_OUT';
        } else {
          derivedStatus = 'ACTIVE';
        }
      }

      // Explicitly preserve populated references to avoid them being stripped by lean()
      return {
        ...booking,
        status: derivedStatus, // Ensure status is always set
        customerId: booking.customerId,
        roomId: booking.roomId,
        roomIds: booking.roomIds,
        _calculatedTotals: {
          roomTotal,
          posCharges,
          grandTotal,
          nights,
          totalPaid,
        },
      } as any;
    });
  },

  /**
   * Get booking history (with checkOutDate) with calculated totals
   */
  async getHistory(): Promise<IBookingDocument[]> {
    const bookings = await Booking.find({ 
      status: 'CHECKED_OUT',
      checkOutDate: { $ne: null } 
    })
      .populate({
        path: 'customerId',
        select: 'fullName phone email adhaarNumber',
        model: 'Customer',
      })
      .populate({
        path: 'roomId',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .populate({
        path: 'roomIds',
        select: 'roomNumber type pricePerNight',
        model: 'Room',
      })
      .sort({ checkOutDate: -1 })
      .lean() as unknown as (IBookingDocument & { roomId: any; roomIds?: any[]; customerId: any })[];

    // Get all payment totals for these bookings
    const bookingIds = bookings.map((b: any) => b._id);
    const payments = await HotelPayment.find({ bookingId: { $in: bookingIds } }).lean();
    const paymentMap = new Map<string, number>();
    payments.forEach((payment: any) => {
      const bookingId = payment.bookingId.toString();
      paymentMap.set(bookingId, (paymentMap.get(bookingId) || 0) + payment.amount);
    });

    // Calculate totals for each booking
    return bookings.map((booking: any) => {
      const checkInDate = new Date(booking.checkInDate);
      const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
      const diffTime = checkOutDate.getTime() - checkInDate.getTime();
      const nights = Math.max(1, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const posCharges = booking.posCharges || 0;
      const grandTotal = roomTotal + posCharges;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      // Derive status for old bookings that don't have it
      let derivedStatus = booking.status;
      if (!derivedStatus) {
        if (booking.cancelledAt) {
          derivedStatus = 'CANCELLED';
        } else if (booking.checkOutDate) {
          derivedStatus = 'CHECKED_OUT';
        } else {
          derivedStatus = 'ACTIVE';
        }
      }

      // Explicitly preserve populated references to avoid them being stripped by lean()
      return {
        ...booking,
        status: derivedStatus, // Ensure status is always set
        customerId: booking.customerId,
        roomId: booking.roomId,
        roomIds: booking.roomIds,
        _calculatedTotals: {
          roomTotal,
          posCharges,
          grandTotal,
          nights,
          totalPaid,
        },
      } as any;
    });
  },

  /**
   * Check-in workflow
   */
  async checkIn(data: CheckInDTO): Promise<IBookingDocument> {
    let customerId: Types.ObjectId;

    // Handle customer creation or lookup
    if (data.customerId) {
      // Use existing customer
      const customer = await Customer.findById(data.customerId);
      if (!customer) {
        throw new Error('Customer not found');
      }
      customerId = customer._id;
    } else if (data.customerData) {
      // Validate customerData structure
      if (!data.customerData.fullName || !data.customerData.phone) {
        throw new Error('Customer data must include fullName and phone');
      }

      // Create new customer or find existing by phone (more reliable than Aadhaar)
      try {
        // First try to find existing customer by phone
        const existingByPhone = await customerService.getByPhone(data.customerData.phone);
        if (existingByPhone) {
          customerId = existingByPhone._id;
        } else if (data.customerData.adhaarNumber) {
          // If phone not found and Aadhaar provided, try by Aadhaar
          const existingByAadhaar = await customerService.getByAadhaar(data.customerData.adhaarNumber);
          if (existingByAadhaar) {
            customerId = existingByAadhaar._id;
          } else {
            // Create new customer
            const newCustomer = await customerService.create(data.customerData);
            if (!newCustomer || !newCustomer._id) {
              throw new Error('Failed to create customer - customer was not saved');
            }
            customerId = newCustomer._id;
          }
        } else {
          // No Aadhaar provided, create new customer
          const newCustomer = await customerService.create(data.customerData);
          if (!newCustomer || !newCustomer._id) {
            throw new Error('Failed to create customer - customer was not saved');
          }
          customerId = newCustomer._id;
        }
      } catch (error) {
        // Re-throw with more context
        const message = error instanceof Error ? error.message : 'Failed to create or find customer';
        throw new Error(`Customer creation failed: ${message}`);
      }
    } else {
      throw new Error('Either customerId or customerData must be provided');
    }

    // Normalize requested rooms (multi-room support with legacy fallback)
    const requestedRoomIds = Array.isArray(data.roomIds) && data.roomIds.length > 0
      ? Array.from(new Set(data.roomIds))
      : data.roomId
        ? [data.roomId]
        : [];

    if (requestedRoomIds.length === 0) {
      throw new Error('At least one room must be selected for check-in');
    }

    // Load rooms and validate existence
    const rooms = await Room.find({ _id: { $in: requestedRoomIds } }).lean();
    if (rooms.length !== requestedRoomIds.length) {
      throw new Error('One or more selected rooms were not found');
    }

    // Validate and process check-in date (default to current date for backward compatibility)
    const checkInDate = data.checkInDate
      ? (typeof data.checkInDate === 'string' ? new Date(data.checkInDate) : data.checkInDate)
      : new Date();

    // Validate and process expected checkout date
    if (!data.expectedCheckOutAt) {
      throw new Error('Expected check-out date is required');
    }

    const expectedCheckOutAt = typeof data.expectedCheckOutAt === 'string'
      ? new Date(data.expectedCheckOutAt)
      : data.expectedCheckOutAt;

    // Validate expected checkout is after check-in
    if (expectedCheckOutAt <= checkInDate) {
      throw new Error('Expected check-out date must be after check-in date');
    }

    // Validate check-in date is not in the past (only allow current date or future)
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Reset to start of day for comparison
    const checkInDateOnly = new Date(checkInDate);
    checkInDateOnly.setHours(0, 0, 0, 0);
    
    if (checkInDateOnly < now) {
      throw new Error('Check-in date cannot be in the past');
    }

    // Check room availability based on check-in date
    // For immediate check-in (today), check current room status
    // For future check-in, check for overlapping bookings
    const isFutureBooking = checkInDateOnly > now;
    
    if (!isFutureBooking) {
      // For immediate check-in, validate current room status
      const unavailableRooms = rooms.filter((r) => r.status !== 'available');
      if (unavailableRooms.length > 0) {
        const numbers = unavailableRooms.map((r) => r.roomNumber).join(', ');
        throw new Error(`Rooms ${numbers} are not available for check-in`);
      }
    }

    // Check for conflicting bookings (active bookings that overlap with requested dates)
    // A booking conflicts if:
    // - It's not cancelled
    // - It overlaps with the requested date range
    // Two date ranges overlap if: (start1 < end2) AND (end1 > start2)
    const conflictingBookings = await Booking.find({
      cancelledAt: null,
      status: { $ne: 'CANCELLED' },
      $and: [
        {
          $or: [
            { roomId: { $in: requestedRoomIds } },
            { roomIds: { $in: requestedRoomIds } },
          ],
        },
        {
          $or: [
            // Active booking: check-in date is before requested checkout AND expected checkout is after requested check-in
            {
              checkOutDate: null,
              checkInDate: { $lt: expectedCheckOutAt },
              expectedCheckOutAt: { $gt: checkInDate },
            },
            // Checked out booking: check-in date is before requested checkout AND checkout date is after requested check-in
            {
              $and: [
                { checkOutDate: { $ne: null } },
                { checkInDate: { $lt: expectedCheckOutAt } },
                { checkOutDate: { $gt: checkInDate } },
              ],
            },
          ],
        },
      ],
    })
      .populate('roomId', 'roomNumber')
      .lean();

    if (conflictingBookings.length > 0) {
      // Derive conflicting room numbers for a helpful message
      const conflictRoomIds = new Set<string>();
      conflictingBookings.forEach((b: any) => {
        if (b.roomId) {
          conflictRoomIds.add(
            typeof b.roomId === 'object' && b.roomId !== null
              ? b.roomId._id?.toString() || b.roomId._id
              : b.roomId.toString()
          );
        }
        if (Array.isArray(b.roomIds)) {
          b.roomIds.forEach((id: any) => conflictRoomIds.add(id.toString()));
        }
      });

      const conflictRooms = rooms
        .filter((r) => conflictRoomIds.has(r._id.toString()))
        .map((r) => r.roomNumber)
        .join(', ');

      throw new Error(
        conflictRooms
          ? `Rooms ${conflictRooms} are already booked for the selected dates`
          : 'One or more selected rooms are already booked for the selected dates'
      );
    }

    // Calculate intended nights (difference in nights, minimum 1)
    const diffTime = expectedCheckOutAt.getTime() - checkInDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const intendedNights = Math.max(1, diffDays);

    // Calculate initial base room charge using all selected rooms
    const totalNightlyRate = rooms.reduce(
      (sum, room) => sum + (room.pricePerNight || 0),
      0
    );

    // Validate and apply discount (per room per night)
    const discount = data.discount || 0;
    if (discount < 0) {
      throw new Error('Discount cannot be negative');
    }

    // Validate discount doesn't exceed room price per night
    // Check each room to ensure discount doesn't exceed any room's price
    const minRoomPrice = Math.min(...rooms.map((room) => room.pricePerNight || 0));
    if (discount > minRoomPrice) {
      throw new Error(`Discount (₹${discount}) cannot exceed the minimum room price per night (₹${minRoomPrice})`);
    }

    // Calculate effective nightly rate after discount
    // Discount is applied per room, so total discount = discount * number of rooms
    const totalDiscountPerNight = discount * rooms.length;
    const effectiveNightlyRate = totalNightlyRate - totalDiscountPerNight;
    
    // Ensure effective rate is not negative
    if (effectiveNightlyRate < 0) {
      throw new Error('Discount is too high - would result in negative room charge');
    }

    // Calculate base room charge with discount applied
    const baseRoomCharge = intendedNights * effectiveNightlyRate;

    // Map requestedRoomIds to ObjectIds in the same order
    const roomIdMap = new Map<string, Types.ObjectId>();
    rooms.forEach((room) => {
      roomIdMap.set(room._id.toString(), room._id as Types.ObjectId);
    });
    const normalizedRoomIds: Types.ObjectId[] = requestedRoomIds.map((id) => {
      const objId = roomIdMap.get(id.toString());
      if (!objId) {
        // Fallback: should not happen due to earlier validation
        return new Types.ObjectId(id);
      }
      return objId;
    });

    // Create booking with simple financial model
    const booking = new Booking({
      customerId,
      // For backward compatibility, set legacy roomId to the first room
      roomId: normalizedRoomIds[0],
      // New preferred field: all rooms in this booking
      roomIds: normalizedRoomIds,
      checkInDate,
      expectedCheckOutAt,
      intendedNights,
      nightsCharged: 0, // No charges at check-in
      reasonForVisit: data.reasonForVisit,
      numberOfGuests: data.numberOfGuests,
      idProofType: data.idProofType,
      idProofNumber: data.idProofNumber,
      paymentStatus: 'unpaid',
      status: 'ACTIVE',
      discount: discount, // Store discount per room per night
      baseRoomCharge, // Already calculated with discount applied
      extraCharges: 0,
      posCharges: 0,
      totalAmount: baseRoomCharge, // baseRoomCharge + extraCharges + posCharges
      amountPaid: 0,
      balanceDue: baseRoomCharge, // totalAmount - amountPaid
      roomCharges: [],
    });

    const savedBooking = await booking.save();

    // Only update room statuses to occupied if check-in date is today or in the past
    // For future bookings, keep rooms as available until check-in date
    // Reuse checkInDateOnly from earlier in the function
    if (checkInDateOnly <= now) {
      // Immediate check-in or past date: mark rooms as occupied
      await Room.updateMany(
        { _id: { $in: normalizedRoomIds } },
        { status: 'occupied' }
      );
    }
    // For future bookings, rooms remain available until check-in date

    // Populate and return
    return Booking.findById(savedBooking._id)
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .populate('roomIds', 'roomNumber type pricePerNight')
      .lean() as unknown as Promise<IBookingDocument>;
  },

  /**
   * Check-out workflow
   */
  async checkOut(data: CheckOutDTO): Promise<IBookingDocument> {
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { roomId: any; roomIds?: any[] };

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.checkOutDate) {
      throw new Error('Booking already checked out');
    }

    // Convert checkOutDate to Date object if it's a string
    const checkOutDate = data.checkOutDate
      ? (typeof data.checkOutDate === 'string' ? new Date(data.checkOutDate) : data.checkOutDate)
      : new Date();
    const checkInDate = new Date(booking.checkInDate);

    // Validate check-out date
    if (checkOutDate < checkInDate) {
      throw new Error('Check-out date cannot be before check-in date');
    }

    // Get current booking to check ledger and nightsCharged
    const currentBooking = await Booking.findById(data.bookingId);
    if (!currentBooking) {
      throw new Error('Booking not found');
    }

    // Calculate actual nights stayed (used for reports and optional adjustments)
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const actualNights = Math.max(1, diffDays); // At least 1 night

    // Get room details (support multi-room bookings)
    const bookingRoomIds = getRoomIds(currentBooking as unknown as IBookingDocument);
    let rooms = [] as Array<Awaited<ReturnType<typeof Room.findById>> extends (infer U)[] ? U : any>;
    if (bookingRoomIds.length > 0) {
      rooms = await Room.find({ _id: { $in: bookingRoomIds } }).lean();
      if (!rooms || rooms.length === 0) {
        throw new Error('Rooms not found for booking');
      }
    } else {
      // Fallback to legacy single room
      const legacyRoomId = (booking.roomId as any)?._id || booking.roomId;
      const legacyRoom = await Room.findById(legacyRoomId).lean();
      if (!legacyRoom) {
      throw new Error('Room not found');
    }
      rooms = [legacyRoom];
    }

    // Total nightly rate is the sum of all room prices
    const totalNightlyRate = rooms.reduce(
      (sum: number, r: any) => sum + (r.pricePerNight || 0),
      0
    );
    const primaryRoom = rooms[0];

    const nightsCharged = currentBooking.nightsCharged || 0;

    // CHECKOUT ADJUSTMENT LOGIC
    // IMPORTANT: Do not automatically add extra nights/charges for overdue stays.
    // Behaviour:
    // - If nightsCharged < actualNights (guest stayed longer / overdue): KEEP existing charges as-is.
    //   Any extra nights or charges must be explicitly applied via adjustStay or edit flows.
    // - If nightsCharged > actualNights (guest stayed fewer nights than already charged):
    //   Reduce baseRoomCharge to refund unused nights.
    // - If nightsCharged === actualNights: No adjustment needed.

    // Get current booking financial state
    const currentBaseRoomCharge = currentBooking.baseRoomCharge || 0;
    const currentExtraCharges = currentBooking.extraCharges || 0;
    const currentPosCharges = currentBooking.posCharges || 0;
    const currentAmountPaid = currentBooking.amountPaid || 0;
    
    // Adjust baseRoomCharge if needed
    let newBaseRoomCharge = currentBaseRoomCharge;
    let newNightsCharged = nightsCharged;

    if (nightsCharged > actualNights) {
      // Guest left early - reduce baseRoomCharge so they are not overcharged
      const nightsOvercharged = nightsCharged - actualNights;
      const refundAmount = nightsOvercharged * totalNightlyRate;
      newBaseRoomCharge = currentBaseRoomCharge - refundAmount;
      newNightsCharged = actualNights;
      console.log(
        `[CHECKOUT] Adjusted baseRoomCharge by -₹${refundAmount} for ${nightsOvercharged} unused night(s) for booking ${data.bookingId}`
      );
    }
    // When nightsCharged <= actualNights we intentionally do NOT increase charges automatically.

    // Calculate final totals using simple financial model: baseRoomCharge + extraCharges + posCharges
    const finalTotalAmount = newBaseRoomCharge + currentExtraCharges + currentPosCharges;
    const finalBalanceDue = finalTotalAmount - currentAmountPaid;

    // Prepare update data using simple financial model
    const updateData: any = {
      checkOutDate,
      status: 'CHECKED_OUT',
      baseRoomCharge: newBaseRoomCharge,
      totalAmount: finalTotalAmount,
      balanceDue: finalBalanceDue,
      // nightsCharged:
      // - stays the same for overdue stays (no automatic extra nights)
      // - is reduced for early departures to match actual nights
      nightsCharged: newNightsCharged,
    };

    // Add stay rating if provided
    if (data.stayRating) {
      updateData.stayRating = {
        stars: data.stayRating.stars,
        notes: data.stayRating.notes || '',
        ratedAt: new Date(),
      };
    }

    // Update booking
    const updatedBooking = await Booking.findByIdAndUpdate(
      data.bookingId,
      {
        $set: updateData,
      },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .populate('roomIds', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    // Update room status to cleaning_required for ALL rooms
    const roomIdsToUpdate = rooms.map((r: any) => r._id);
    await Room.updateMany(
      { _id: { $in: roomIdsToUpdate } },
      { status: 'cleaning' }
    );

    // Create cleaning required notifications for each room
    for (const room of rooms as any[]) {
    await createNotification(
      'cleaning_required',
      `Room ${room.roomNumber} requires cleaning after checkout.`,
      'warning',
        { roomId: room._id.toString(), bookingId: booking._id.toString() }
    );
    }

    // Update customer's totalSpent
    const customerId = typeof updatedBooking.customerId === 'object'
      ? (updatedBooking.customerId as any)._id
      : updatedBooking.customerId;
    if (customerId) {
      await customerService.updateTotalSpent(customerId.toString());
    }

    // Calculate room charges total from baseRoomCharge for report
    const roomTotalForReport = updatedBooking.baseRoomCharge || 0;

    // Calculate total discount: discount per room per night × nights × number of rooms
    const discountPerRoomPerNight = updatedBooking.discount || 0;
    const numberOfRooms = Array.isArray(updatedBooking.roomIds) && updatedBooking.roomIds.length > 0
      ? updatedBooking.roomIds.length
      : 1;
    const totalDiscount = discountPerRoomPerNight > 0
      ? discountPerRoomPerNight * actualNights * numberOfRooms
      : 0;

    // Create stay report
    const customer = await Customer.findById(booking.customerId).lean();
    if (customer) {
      await HotelStayReport.create({
        bookingId: booking._id,
        roomNumber: primaryRoom.roomNumber,
        roomType: primaryRoom.type,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        adhaarNumber: customer.adhaarNumber,
        checkInDate: checkInDate,
        checkOutDate: checkOutDate,
        numberOfNights: actualNights,
        reasonForVisit: booking.reasonForVisit,
        numberOfGuests: booking.numberOfGuests,
        roomTotal: roomTotalForReport,
        discount: totalDiscount > 0 ? totalDiscount : undefined,
        miniMartTotal: updatedBooking.posCharges || 0,
        grandTotal: finalTotalAmount,
      });
    }

    // Create invoice record
    try {
      const Invoice = (await import('../../models/Invoice')).default;
      const customer = await Customer.findById(booking.customerId).lean();
      
      // Generate invoice number from booking
      const invoiceNumber = `HOTEL-${booking._id.toString().slice(-8).toUpperCase()}-${Date.now().toString().slice(-6)}`;
      
      await Invoice.create({
        invoiceNumber,
        type: 'hotel',
        customerName: customer?.fullName || 'Guest',
        customerPhone: customer?.phone,
        totalAmount: finalTotalAmount,
        referenceId: booking._id,
      });
    } catch (error) {
      // Don't fail checkout if invoice creation fails
      console.error('[CHECKOUT] Failed to create invoice:', error);
    }

    return updatedBooking;
  },

  /**
   * Add an additional room to an existing active booking (multi-room support)
   */
  async addRoomToBooking(bookingId: string, roomId: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(bookingId).lean() as unknown as IBookingDocument;

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.status !== 'ACTIVE' || booking.checkOutDate) {
      throw new Error('Can only add rooms to active bookings');
    }

    // Normalize existing room ids and ensure room is not already part of this booking
    const existingRoomIds = getRoomIds(booking);
    if (existingRoomIds.some((id) => id.toString() === roomId)) {
      throw new Error('Room is already attached to this booking');
    }

    // Validate room
    const room = await Room.findById(roomId).lean();
    if (!room) {
      throw new Error('Room not found');
    }
    if (room.status !== 'available') {
      throw new Error('Room is not available');
    }

    // Ensure no other active booking is already using this room
    const conflictingBooking = await Booking.findOne({
      _id: { $ne: bookingId },
      checkOutDate: null,
      cancelledAt: null,
      status: { $ne: 'CANCELLED' },
      $or: [
        { roomId },
        { roomIds: roomId },
      ],
    }).lean();

    if (conflictingBooking) {
      throw new Error('Room already has an active booking');
    }

    // Determine remaining nights from "now" until expected checkout
    const now = new Date();
    let expectedCheckOutAt: Date;
    if (booking.expectedCheckOutAt) {
      expectedCheckOutAt = new Date(booking.expectedCheckOutAt);
    } else {
      // Fallback for very old bookings: derive from intended nights
      const checkIn = new Date(booking.checkInDate);
      expectedCheckOutAt = new Date(checkIn);
      const nights = booking.intendedNights && booking.intendedNights > 0
        ? booking.intendedNights
        : 1;
      expectedCheckOutAt.setDate(expectedCheckOutAt.getDate() + nights);
    }

    const dayMs = 1000 * 60 * 60 * 24;
    let remainingNights = 1;
    if (expectedCheckOutAt > now) {
      const diffTime = expectedCheckOutAt.getTime() - now.getTime();
      remainingNights = Math.max(1, Math.floor(diffTime / dayMs));
    }

    // Additional base room charge only for remaining nights for this new room
    const additionalBaseCharge = remainingNights * (room.pricePerNight || 0);

    const currentBaseRoomCharge = booking.baseRoomCharge || 0;
    const currentExtraCharges = booking.extraCharges || 0;
    const currentPosCharges = booking.posCharges || 0;
    const currentAmountPaid = booking.amountPaid || 0;

    const newBaseRoomCharge = currentBaseRoomCharge + additionalBaseCharge;
    const newTotalAmount = newBaseRoomCharge + currentExtraCharges + currentPosCharges;
    const newBalanceDue = newTotalAmount - currentAmountPaid;

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        $set: {
          baseRoomCharge: newBaseRoomCharge,
          totalAmount: newTotalAmount,
          balanceDue: newBalanceDue,
        },
        $addToSet: {
          roomIds: new Types.ObjectId(roomId),
        },
      },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .populate('roomIds', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    // Mark the new room as occupied
    await Room.findByIdAndUpdate(roomId, { status: 'occupied' });

    return updatedBooking;
  },

  /**
   * Remove a room from an existing active booking (for remaining stay only)
   */
  async removeRoomFromBooking(bookingId: string, roomId: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(bookingId).lean() as unknown as IBookingDocument;

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.status !== 'ACTIVE' || booking.checkOutDate) {
      throw new Error('Can only remove rooms from active bookings');
    }

    const existingRoomIds = getRoomIds(booking);
    if (!existingRoomIds.some((id) => id.toString() === roomId)) {
      throw new Error('Room is not attached to this booking');
    }

    if (existingRoomIds.length <= 1) {
      throw new Error('Cannot remove the last room from a booking. Cancel the booking instead.');
    }

    const room = await Room.findById(roomId).lean();
    if (!room) {
      throw new Error('Room not found');
    }

    // Determine remaining nights from "now" until expected checkout
    const now = new Date();
    let expectedCheckOutAt: Date;
    if (booking.expectedCheckOutAt) {
      expectedCheckOutAt = new Date(booking.expectedCheckOutAt);
    } else {
      const checkIn = new Date(booking.checkInDate);
      expectedCheckOutAt = new Date(checkIn);
      const nights = booking.intendedNights && booking.intendedNights > 0
        ? booking.intendedNights
        : 1;
      expectedCheckOutAt.setDate(expectedCheckOutAt.getDate() + nights);
    }

    const dayMs = 1000 * 60 * 60 * 24;
    let remainingNights = 1;
    if (expectedCheckOutAt > now) {
      const diffTime = expectedCheckOutAt.getTime() - now.getTime();
      remainingNights = Math.max(1, Math.floor(diffTime / dayMs));
    }

    const reduction = remainingNights * (room.pricePerNight || 0);

    const currentBaseRoomCharge = booking.baseRoomCharge || 0;
    const currentExtraCharges = booking.extraCharges || 0;
    const currentPosCharges = booking.posCharges || 0;
    const currentAmountPaid = booking.amountPaid || 0;

    // Do not allow negative charges
    const newBaseRoomCharge = Math.max(0, currentBaseRoomCharge - reduction);
    const newTotalAmount = newBaseRoomCharge + currentExtraCharges + currentPosCharges;
    const newBalanceDue = Math.max(0, newTotalAmount - currentAmountPaid);

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        $set: {
          baseRoomCharge: newBaseRoomCharge,
          totalAmount: newTotalAmount,
          balanceDue: newBalanceDue,
        },
        $pull: {
          roomIds: new Types.ObjectId(roomId),
        },
      },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .populate('roomIds', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    // Mark the removed room as available again
    await Room.findByIdAndUpdate(roomId, { status: 'available' });

    return updatedBooking;
  },

  /**
   * Early Checkout - Adjust room charges based on actual stay duration
   * Does NOT complete checkout, only adjusts charges
   */
  async earlyCheckout(bookingId: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(bookingId)
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { roomId: any; roomIds?: any[] };

    if (!booking) {
      throw new Error('Booking not found');
    }

    // Only allow early checkout for ACTIVE bookings
    if (booking.status !== 'ACTIVE' || booking.checkOutDate) {
      throw new Error('Early checkout can only be applied to active bookings');
    }

    // Check if early checkout was already applied
    if (booking.actualNightsStayed !== null && booking.actualNightsStayed !== undefined) {
      throw new Error('Early checkout has already been applied to this booking');
    }

    // Get room details (support multi-room bookings)
    const bookingRoomIds = getRoomIds(booking as unknown as IBookingDocument);
    let rooms = [] as Array<Awaited<ReturnType<typeof Room.findById>> extends (infer U)[] ? U : any>;
    if (bookingRoomIds.length > 0) {
      rooms = await Room.find({ _id: { $in: bookingRoomIds } }).lean();
      if (!rooms || rooms.length === 0) {
        throw new Error('Rooms not found for booking');
      }
    } else {
      // Fallback to legacy single room
      const legacyRoomId = (booking.roomId as any)?._id || booking.roomId;
      const legacyRoom = await Room.findById(legacyRoomId).lean();
      if (!legacyRoom) {
      throw new Error('Room not found');
      }
      rooms = [legacyRoom];
    }

    const totalNightlyRate = rooms.reduce(
      (sum: number, r: any) => sum + (r.pricePerNight || 0),
      0
    );

    // Calculate actual nights stayed
    const checkInDate = new Date(booking.checkInDate);
    const checkoutAt = new Date(); // Current time
    const diffTime = checkoutAt.getTime() - checkInDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const actualNightsStayed = Math.max(1, diffDays); // Minimum 1 night

    // Cannot increase nights using early checkout
    if (actualNightsStayed > booking.intendedNights) {
      throw new Error('Actual nights stayed cannot exceed intended nights. Use normal checkout instead.');
    }


    // Recalculate POS charges from roomCharges array (sum all room charge totals)
    const roomCharges = (booking.roomCharges || []) as any[];
    const recalculatedPosCharges = roomCharges.reduce((sum, charge) => sum + (charge.total || 0), 0);

    // Get current booking financial state
    const currentBaseRoomCharge = booking.baseRoomCharge || 0;
    const currentExtraCharges = booking.extraCharges || 0;
    const currentAmountPaid = booking.amountPaid || 0;

    // Recalculate baseRoomCharge based on actual nights stayed
    const newBaseRoomCharge = actualNightsStayed * totalNightlyRate;

    // Recalculate totals with updated POS charges
    const newTotalAmount = newBaseRoomCharge + currentExtraCharges + recalculatedPosCharges;
    
    // Urgent checkout: Mark as fully paid (balance = 0, amountPaid = newTotalAmount)
    const newAmountPaid = newTotalAmount;
    const newBalanceDue = 0;
    const newPaymentStatus: 'paid' = 'paid';
    const checkoutDate = new Date();

    // Update booking with adjusted charges and mark as checked out
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        $set: {
          actualNightsStayed,
          baseRoomCharge: newBaseRoomCharge,
          posCharges: recalculatedPosCharges,
          miniMartTotal: recalculatedPosCharges, // Keep for backward compatibility
          totalAmount: newTotalAmount,
          amountPaid: newAmountPaid,
          balanceDue: newBalanceDue,
          paymentStatus: newPaymentStatus,
          checkOutDate: checkoutDate,
          status: 'CHECKED_OUT',
          isUrgentCheckout: true,
          nightsCharged: actualNightsStayed, // Update nightsCharged to match actual
        },
      },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    // Update room status to cleaning_required for ALL rooms in this booking
    const urgentRoomIdsToUpdate = rooms.map((r: any) => r._id);
    await Room.updateMany(
      { _id: { $in: urgentRoomIdsToUpdate } },
      { status: 'cleaning' }
    );

    // Create cleaning required notifications for each room (urgent checkout)
    for (const room of rooms as any[]) {
      await createNotification(
        'cleaning_required',
        `Room ${room.roomNumber} requires cleaning after urgent checkout.`,
        'warning',
        { roomId: room._id.toString(), bookingId: booking._id.toString() }
      );
    }

    // Create stay report entry so Stay Reports / Hotel Reports include urgent checkouts
    const roomTotalForReport = newBaseRoomCharge || 0;
    const stayReportCustomer = await Customer.findById(booking.customerId).lean();
    if (stayReportCustomer && rooms[0]) {
      await HotelStayReport.create({
        bookingId: booking._id,
        roomNumber: rooms[0].roomNumber,
        roomType: rooms[0].type,
        customerName: stayReportCustomer.fullName,
        customerPhone: stayReportCustomer.phone,
        adhaarNumber: stayReportCustomer.adhaarNumber,
        checkInDate,
        checkOutDate: checkoutDate,
        numberOfNights: actualNightsStayed,
        reasonForVisit: booking.reasonForVisit,
        numberOfGuests: booking.numberOfGuests,
        roomTotal: roomTotalForReport,
        miniMartTotal: updatedBooking.posCharges || 0,
        grandTotal: newTotalAmount,
      });
    }

    // Update customer's totalSpent
    const customerId = typeof updatedBooking.customerId === 'object'
      ? updatedBooking.customerId._id
      : updatedBooking.customerId;
    if (customerId) {
      await customerService.updateTotalSpent(customerId.toString());
    }

    return updatedBooking;
  },

  /**
   * Reschedule a booking (change check-in and check-out dates)
   */
  async reschedule(data: {
    bookingId: string;
    newCheckInDate: Date;
    newCheckOutDate?: Date;
  }): Promise<IBookingDocument> {
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { roomId: any };

    if (!booking) {
      throw new Error('Booking not found');
    }

    const newCheckIn = new Date(data.newCheckInDate);
    const newCheckOut = data.newCheckOutDate ? new Date(data.newCheckOutDate) : null;

    // Validate dates (only if checkout is provided)
    if (newCheckOut && newCheckOut <= newCheckIn) {
      throw new Error('Check-out date must be after check-in date');
    }

    // Check for overlapping bookings on the same room
    const roomId = typeof booking.roomId === 'object' ? booking.roomId._id : booking.roomId;

    // Find active bookings (no checkout date) that overlap (only if newCheckOut is provided)
    // Exclude cancelled bookings
    const activeOverlapping = newCheckOut ? await Booking.findOne({
      _id: { $ne: data.bookingId },
      roomId: roomId,
      checkOutDate: null,
      cancelledAt: null,
      status: { $ne: 'CANCELLED' },
      checkInDate: { $lte: newCheckOut },
    }) : null;

    // Find completed bookings that overlap (only if newCheckOut is provided)
    // Exclude cancelled bookings
    const completedOverlapping = newCheckOut ? await Booking.findOne({
      _id: { $ne: data.bookingId },
      roomId: roomId,
      checkOutDate: { $ne: null },
      cancelledAt: null,
      status: { $ne: 'CANCELLED' },
      $or: [
        {
          checkInDate: { $lte: newCheckOut },
          checkOutDate: { $gte: newCheckIn },
        },
      ],
    }) : null;

    const overlapping = activeOverlapping || completedOverlapping;

    if (overlapping) {
      throw new Error('Room is already booked for the selected dates');
    }

    // Calculate new nights (only if checkout is provided)
    let nights = 0;
    if (newCheckOut) {
      const diffTime = newCheckOut.getTime() - newCheckIn.getTime();
      nights = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }

    // Preserve checkOutDate state - if booking was active (no checkout), keep it null
    // Only set checkOutDate if the booking already had one
    const updateData: any = {
      checkInDate: newCheckIn,
    };

    // Only update checkOutDate if booking already had one (preserve active status)
    if (booking.checkOutDate) {
      updateData.checkOutDate = newCheckOut;
    }
    // If booking was active (no checkout), keep checkOutDate as null

    // Update expectedCheckOutAt if newCheckOut is provided
    if (newCheckOut) {
      // Recalculate intendedNights based on new dates
      const diffTime = newCheckOut.getTime() - newCheckIn.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      const intendedNights = Math.max(1, diffDays);
      updateData.expectedCheckOutAt = newCheckOut;
      updateData.intendedNights = intendedNights;
    } else {
      // If no newCheckOut, preserve existing expectedCheckOutAt or set based on checkIn
      // For old bookings without expectedCheckOutAt, calculate from checkIn + 1 day
      if (!booking.expectedCheckOutAt) {
        const defaultCheckOut = new Date(newCheckIn);
        defaultCheckOut.setDate(defaultCheckOut.getDate() + 1);
        updateData.expectedCheckOutAt = defaultCheckOut;
        updateData.intendedNights = 1;
      }
    }

    // Update booking
    const updatedBooking = await Booking.findByIdAndUpdate(
      data.bookingId,
      {
        $set: updateData,
      },
      { new: true, runValidators: false } // Disable validators to allow old bookings without expectedCheckOutAt
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as Promise<IBookingDocument>;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    return updatedBooking;
  },

  /**
   * Adjust stay (extend or reduce checkout date)
   * Only updates expectedCheckOutAt, NOT checkOutDate (booking remains active)
   * Recalculates room charges and financial totals
   */
  async adjustStay(data: {
    bookingId: string;
    newCheckOutDate: Date;
  }): Promise<IBookingDocument> {
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { roomId: any };

    if (!booking) {
      throw new Error('Booking not found');
    }

    // Only allow adjustment for ACTIVE bookings
    if (booking.status !== 'ACTIVE' || booking.checkOutDate) {
      throw new Error('Can only adjust stay for active bookings');
    }

    // Cannot adjust if early checkout was already applied
    if (booking.actualNightsStayed !== null && booking.actualNightsStayed !== undefined) {
      throw new Error('Cannot adjust stay after early checkout has been applied');
    }

    const checkIn = new Date(booking.checkInDate);
    const newCheckOut = new Date(data.newCheckOutDate);

    // Validate dates
    if (newCheckOut <= checkIn) {
      throw new Error('Check-out date must be after check-in date');
    }

    // Check for overlapping bookings if extending (exclude cancelled bookings)
    const roomId = typeof booking.roomId === 'object' ? booking.roomId._id : booking.roomId;
    const overlapping = await Booking.findOne({
      _id: { $ne: data.bookingId },
      roomId: roomId,
      checkOutDate: null,
      cancelledAt: null,
      status: 'ACTIVE',
      $or: [
        {
          expectedCheckOutAt: { $gte: checkIn, $lte: newCheckOut }
        },
        {
          checkInDate: { $lte: newCheckOut, $gte: checkIn }
        }
      ]
    });

    if (overlapping) {
      throw new Error('Cannot extend stay - room is already booked for the extended period');
    }

    // Get room details for price calculation (support multiple rooms)
    const bookingRoomIds = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
      ? booking.roomIds.map((id: any) => id.toString())
      : [roomId.toString()];
    
    const rooms = await Room.find({ _id: { $in: bookingRoomIds } }).lean();
    if (!rooms || rooms.length === 0) {
      throw new Error('Rooms not found for booking');
    }

    // Calculate new intended nights
    const diffTime = newCheckOut.getTime() - checkIn.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const newIntendedNights = Math.max(1, diffDays);

    // Calculate total nightly rate for all rooms
    const totalNightlyRate = rooms.reduce(
      (sum: number, r: any) => sum + (r.pricePerNight || 0),
      0
    );
    
    // Get discount and apply it
    const numberOfRooms = rooms.length;
    const discountPerRoomPerNight = booking.discount || 0;
    const totalDiscountPerNight = discountPerRoomPerNight * numberOfRooms;
    const effectiveNightlyRate = totalNightlyRate - totalDiscountPerNight;
    
    // Recalculate baseRoomCharge based on new intended nights with discount applied
    const newBaseRoomCharge = Math.max(0, newIntendedNights * effectiveNightlyRate);

    // Get current financial state
    const currentExtraCharges = booking.extraCharges || 0;
    const currentPosCharges = booking.posCharges || 0;
    const currentAmountPaid = booking.amountPaid || 0;

    // Recalculate totals
    const newTotalAmount = newBaseRoomCharge + currentExtraCharges + currentPosCharges;
    const newBalanceDue = newTotalAmount - currentAmountPaid;

    // Update payment status based on new balance
    let newPaymentStatus: 'unpaid' | 'partial' | 'paid' = 'unpaid';
    if (currentAmountPaid >= newTotalAmount && currentAmountPaid > 0) {
      newPaymentStatus = 'paid';
    } else if (currentAmountPaid > 0) {
      newPaymentStatus = 'partial';
    }

    // Update booking - ONLY update expectedCheckOutAt, NOT checkOutDate
    const updatedBooking = await Booking.findByIdAndUpdate(
      data.bookingId,
      {
        $set: {
          expectedCheckOutAt: newCheckOut, // Update expected checkout date
          intendedNights: newIntendedNights, // Update intended nights
          baseRoomCharge: newBaseRoomCharge, // Recalculate room charges
          totalAmount: newTotalAmount, // Recalculate total amount
          balanceDue: newBalanceDue, // Recalculate balance due
          paymentStatus: newPaymentStatus, // Update payment status
        },
      },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    return updatedBooking;
  },

  /**
   * Rate a guest stay and save to customer data
   */
  async rateStay(bookingId: string, rating: { stars: number; notes?: string }): Promise<IBookingDocument> {
    const booking = await Booking.findById(bookingId)
      .populate('customerId')
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { customerId: any; roomId: any };

    if (!booking) {
      throw new Error('Booking not found');
    }

    const customerId = typeof booking.customerId === 'object'
      ? booking.customerId._id
      : booking.customerId;

    if (!customerId) {
      throw new Error('Customer not found in booking');
    }

    // Get customer
    const Customer = (await import('../models/Customer')).default;
    const customer = await Customer.findById(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    // Calculate stay duration
    const checkInDate = new Date(booking.checkInDate);
    const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const stayDuration = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    // Get room number
    const roomNumber = typeof booking.roomId === 'object'
      ? booking.roomId.roomNumber
      : 'N/A';

    // Update booking with rating
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        stayRating: {
          stars: rating.stars,
          notes: rating.notes || '',
          ratedAt: new Date(),
        },
      },
      { new: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    // Initialize customerData if it doesn't exist
    if (!customer.customerData) {
      customer.customerData = {
        ratings: [],
        stays: 0,
        totalSpent: 0,
      };
    }

    // Add rating to customer data
    if (!customer.customerData.ratings) {
      customer.customerData.ratings = [];
    }

    // Check if rating already exists for this booking
    const existingRatingIndex = customer.customerData.ratings.findIndex(
      (r: any) => r.bookingId.toString() === bookingId
    );

    const ratingEntry = {
      bookingId: bookingId,
      stars: rating.stars,
      notes: rating.notes || '',
      ratedAt: new Date(),
      roomNumber: roomNumber,
      stayDuration: stayDuration,
    };

    if (existingRatingIndex >= 0) {
      // Update existing rating
      customer.customerData.ratings[existingRatingIndex] = ratingEntry;
    } else {
      // Add new rating
      customer.customerData.ratings.push(ratingEntry);
    }

    // Update stays count (count unique bookings)
    const uniqueBookings = new Set(
      customer.customerData.ratings.map((r: any) => r.bookingId.toString())
    );
    customer.customerData.stays = uniqueBookings.size;

    // Update totalSpent from all completed bookings
    await customerService.updateTotalSpent(customerId.toString());

    await customer.save();

    return updatedBooking;
  },

  /**
   * Cancel a booking
   * Only ACTIVE or UPCOMING bookings can be cancelled
   */
  async cancelBooking(bookingId: string, reason: string, performedBy: string): Promise<IBookingDocument> {
    const booking = await Booking.findById(bookingId)
      .populate('roomId')
      .populate('customerId')
      .lean() as any;

    if (!booking) {
      throw new Error('Booking not found');
    }

    // Only allow cancellation of active bookings (not checked out, not already cancelled)
    if (booking.checkOutDate) {
      throw new Error('Cannot cancel a booking that has already been checked out');
    }

    if (booking.cancelledAt) {
      throw new Error('Booking is already cancelled');
    }

    // Update booking
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        $set: {
          cancelledAt: new Date(),
          cancellationReason: reason,
          status: 'CANCELLED',
        },
      },
      { new: true, runValidators: false }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to cancel booking');
    }

    // Update room status to available if it was occupied
    const room = booking.roomId as any;
    if (room && room.status === 'occupied') {
      await Room.findByIdAndUpdate(booking.roomId, { status: 'available' });
    }

    return updatedBooking;
  },

  /**
   * Edit booking - update room price, nights, extra charges, or customer
   * Admin only
   */
  async editBooking(
    bookingId: string,
    updates: {
      pricePerNight?: number;
      nights?: number;
      extraCharges?: number;
      customerId?: string;
      numberOfGuests?: number;
    }
  ): Promise<IBookingDocument> {
    const booking = await Booking.findById(bookingId)
      .populate('roomId')
      .populate('roomIds')
      .lean() as any;

    if (!booking) {
      throw new Error('Booking not found');
    }

    // Get current values
    const room = booking.roomId as any;
    const currentPricePerNight = updates.pricePerNight ?? room?.pricePerNight ?? 0;
    const currentNights = updates.nights ?? booking.intendedNights ?? 1;
    const currentExtraCharges = updates.extraCharges ?? booking.extraCharges ?? 0;
    const currentPosCharges = booking.posCharges || 0;
    
    // Get number of rooms and discount
    const numberOfRooms = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
      ? booking.roomIds.length
      : 1;
    const discountPerRoomPerNight = booking.discount || 0;
    
    // Calculate new base room charge with discount applied
    // Discount is applied per room per night, so total discount = discount * numberOfRooms
    const totalDiscountPerNight = discountPerRoomPerNight * numberOfRooms;
    const totalNightlyRate = currentPricePerNight * numberOfRooms;
    const effectiveNightlyRate = totalNightlyRate - totalDiscountPerNight;
    const newBaseRoomCharge = Math.max(0, currentNights * effectiveNightlyRate);

    // Calculate new total amount: baseRoomCharge + extraCharges + posCharges
    const newTotalAmount = Math.max(0, newBaseRoomCharge + currentExtraCharges + currentPosCharges);

    // Calculate new balance due
    const currentAmountPaid = booking.amountPaid || 0;
    const newBalanceDue = Math.max(0, newTotalAmount - currentAmountPaid);

    // Update payment status based on balance
    let newPaymentStatus: 'unpaid' | 'partial' | 'paid' = 'unpaid';
    if (currentAmountPaid >= newTotalAmount && currentAmountPaid > 0) {
      newPaymentStatus = 'paid';
    } else if (currentAmountPaid > 0) {
      newPaymentStatus = 'partial';
    }

    // Update booking
    const updateData: any = {
      baseRoomCharge: newBaseRoomCharge,
      extraCharges: currentExtraCharges,
      totalAmount: newTotalAmount,
      balanceDue: newBalanceDue,
      paymentStatus: newPaymentStatus,
      intendedNights: currentNights,
    };

    // Update customerId if provided
    if (updates.customerId) {
      // Validate that the customer exists
      const customer = await Customer.findById(updates.customerId);
      if (!customer) {
        throw new Error('Customer not found');
      }
      updateData.customerId = updates.customerId;
    }

    // Update numberOfGuests if provided
    if (updates.numberOfGuests !== undefined) {
      updateData.numberOfGuests = updates.numberOfGuests;
    }

    // Update expected checkout date if nights changed
    if (updates.nights && booking.checkInDate) {
      const checkInDate = new Date(booking.checkInDate);
      updateData.expectedCheckOutAt = new Date(checkInDate.getTime() + updates.nights * 24 * 60 * 60 * 1000);
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      { $set: updateData },
      { new: true, runValidators: false }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    return updatedBooking;
  },
};

export default bookingService;

