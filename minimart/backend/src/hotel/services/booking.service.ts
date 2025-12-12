import Booking from '../models/Booking';
import Room from '../models/Room';
import Customer from '../models/Customer';
import HotelStayReport from '../models/HotelStayReport';
import HotelPayment from '../models/HotelPayment';
import { IBookingDocument, CheckInDTO, CheckOutDTO } from '../../types/hotel.types';
import { Types } from 'mongoose';
import customerService from './customer.service';
import createNotification from '../../utils/createNotification';
import ledgerHelper from '../utils/ledger.helper';

export const bookingService = {
  /**
   * Get all bookings with calculated totals
   */
  async getAll(): Promise<IBookingDocument[]> {
    const bookings = await Booking.find()
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .sort({ createdAt: -1 })
      .lean() as unknown as (IBookingDocument & { roomId: any; customerId: any })[];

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
      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      
      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const miniMartTotal = booking.miniMartTotal || 0;
      const grandTotal = roomTotal + miniMartTotal;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      return {
        ...booking,
        _calculatedTotals: {
          roomTotal,
          miniMartTotal,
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
      .lean() as unknown as Promise<IBookingDocument | null>;
  },

  /**
   * Get active bookings (no checkOutDate) with calculated totals
   */
  async getActive(): Promise<IBookingDocument[]> {
    const bookings = await Booking.find({ checkOutDate: null })
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .sort({ checkInDate: -1 })
      .lean() as unknown as (IBookingDocument & { roomId: any; customerId: any })[];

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
      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      
      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const miniMartTotal = booking.miniMartTotal || 0;
      const grandTotal = roomTotal + miniMartTotal;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      return {
        ...booking,
        _calculatedTotals: {
          roomTotal,
          miniMartTotal,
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
    const bookings = await Booking.find({ checkOutDate: { $ne: null } })
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .sort({ checkOutDate: -1 })
      .lean() as unknown as (IBookingDocument & { roomId: any; customerId: any })[];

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
      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      
      const roomPricePerNight = booking.roomId?.pricePerNight || 0;
      const roomTotal = nights * roomPricePerNight;
      const miniMartTotal = booking.miniMartTotal || 0;
      const grandTotal = roomTotal + miniMartTotal;
      const totalPaid = paymentMap.get(booking._id.toString()) || 0;

      return {
        ...booking,
        _calculatedTotals: {
          roomTotal,
          miniMartTotal,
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
      // Create new customer or find existing by Aadhaar
      const existing = await customerService.getByAadhaar(data.customerData.adhaarNumber);
      if (existing) {
        customerId = existing._id;
      } else {
        const newCustomer = await customerService.create(data.customerData);
        customerId = newCustomer._id;
      }
    } else {
      throw new Error('Either customerId or customerData must be provided');
    }

    // Validate room
    const room = await Room.findById(data.roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    // Check if room is available
    if (room.status !== 'available') {
      throw new Error(`Room is ${room.status}. Cannot check in.`);
    }

    // Check if room already has an active booking
    const activeBooking = await Booking.findOne({
      roomId: data.roomId,
      checkOutDate: null,
    });

    if (activeBooking) {
      throw new Error('Room is already occupied');
    }

    // Calculate initial room charge (1 night at check-in, will be updated at checkout)
    const initialRoomTotal = room.pricePerNight;

    // Create booking
    const booking = new Booking({
      customerId,
      roomId: data.roomId,
      checkInDate: new Date(),
      reasonForVisit: data.reasonForVisit,
      numberOfGuests: data.numberOfGuests,
      idProofType: data.idProofType,
      idProofNumber: data.idProofNumber,
      paymentStatus: 'unpaid',
      totalAmount: initialRoomTotal,
      roomCharges: [],
      miniMartTotal: 0,
      ledger: [],
    });

    const savedBooking = await booking.save();

    // Add initial room charge to ledger (1 night)
    await ledgerHelper.initializeLedgerWithRoomCharge(savedBooking._id.toString(), initialRoomTotal, 1);

    // Update room status to occupied
    await Room.findByIdAndUpdate(data.roomId, { status: 'occupied' });

    // Populate and return
    return Booking.findById(savedBooking._id)
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as Promise<IBookingDocument>;
  },

  /**
   * Check-out workflow
   */
  async checkOut(data: CheckOutDTO): Promise<IBookingDocument> {
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { roomId: any };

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

    // Calculate number of nights (rounded up)
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const nights = Math.max(1, diffDays); // At least 1 night

    // Calculate total amount
    const roomId = (booking.roomId as any)?._id || booking.roomId;
    const room = await Room.findById(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    // Calculate room stay total
    const roomStayTotal = nights * room.pricePerNight;
    
    // Get existing miniMartTotal from booking
    const miniMartTotal = booking.miniMartTotal || 0;
    
    // Total amount = room stay + miniMart charges
    const totalAmount = roomStayTotal + miniMartTotal;

    // Get current booking to check ledger
    const currentBooking = await Booking.findById(data.bookingId);
    if (!currentBooking) {
      throw new Error('Booking not found');
    }

    // Check if room charge already exists in ledger
    const hasRoomCharge = currentBooking.ledger?.some((entry: any) => 
      entry.type === 'charge' && entry.description.includes('Room Charge')
    );

    // If no room charge in ledger or nights changed, update/add room charge
    if (!hasRoomCharge || nights > 1) {
      // Calculate difference if updating
      const existingRoomCharge = currentBooking.ledger?.find((entry: any) => 
        entry.type === 'charge' && entry.description.includes('Room Charge')
      );
      
      if (existingRoomCharge) {
        // Update existing room charge
        const oldAmount = existingRoomCharge.amount;
        const difference = roomStayTotal - oldAmount;
        if (difference !== 0) {
          await ledgerHelper.addLedgerEntry(data.bookingId, {
            date: new Date(),
            type: 'charge',
            description: `Room Charge Adjustment (${nights} ${nights === 1 ? 'night' : 'nights'})`,
            amount: difference,
          });
        }
      } else {
        // Add new room charge
        await ledgerHelper.initializeLedgerWithRoomCharge(data.bookingId, roomStayTotal, nights);
      }
    }

    // Prepare update data
    const updateData: any = {
      checkOutDate,
      totalAmount, // This now includes both room stay and miniMartTotal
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
      .lean() as unknown as IBookingDocument;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    // Update room status to cleaning_required (will be set to available after cleaning)
    await Room.findByIdAndUpdate(roomId, { status: 'cleaning' });

    // Create cleaning required notification
    await createNotification(
      'cleaning_required',
      `Room ${room.roomNumber} requires cleaning after checkout.`,
      'warning',
      { roomId: roomId.toString(), bookingId: booking._id.toString() }
    );

    // Update customer's totalSpent
    const customerId = typeof updatedBooking.customerId === 'object' 
      ? updatedBooking.customerId._id 
      : updatedBooking.customerId;
    if (customerId) {
      await customerService.updateTotalSpent(customerId.toString());
    }

    // Check for payment pending notification
    if (updatedBooking.paymentStatus !== 'paid') {
      await createNotification(
        'payment_pending',
        `Payment pending for booking of room ${room.roomNumber}. Total: ₹${totalAmount.toLocaleString()}.`,
        'danger',
        { bookingId: booking._id.toString(), roomId: roomId.toString() }
      );
    }

    // Create stay report
    const customer = await Customer.findById(booking.customerId).lean();
    if (customer) {
      await HotelStayReport.create({
        bookingId: booking._id,
        roomNumber: room.roomNumber,
        roomType: room.type,
        customerName: customer.fullName,
        customerPhone: customer.phone,
        adhaarNumber: customer.adhaarNumber,
        checkInDate: checkInDate,
        checkOutDate: checkOutDate,
        numberOfNights: nights,
        reasonForVisit: booking.reasonForVisit,
        numberOfGuests: booking.numberOfGuests,
        roomTotal: roomStayTotal,
        miniMartTotal: miniMartTotal,
        grandTotal: totalAmount,
      });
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
    const activeOverlapping = newCheckOut ? await Booking.findOne({
      _id: { $ne: data.bookingId },
      roomId: roomId,
      checkOutDate: null,
      checkInDate: { $lte: newCheckOut },
    }) : null;

    // Find completed bookings that overlap (only if newCheckOut is provided)
    const completedOverlapping = newCheckOut ? await Booking.findOne({
      _id: { $ne: data.bookingId },
      roomId: roomId,
      checkOutDate: { $ne: null },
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
      nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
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
      .lean() as unknown as Promise<IBookingDocument>;

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    return updatedBooking;
  },

  /**
   * Adjust stay (extend or reduce checkout date)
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

    const checkIn = new Date(booking.checkInDate);
    const newCheckOut = new Date(data.newCheckOutDate);

    // Validate dates
    if (newCheckOut <= checkIn) {
      throw new Error('Check-out date must be after check-in date');
    }

    // Check for overlapping bookings if extending
    const roomId = typeof booking.roomId === 'object' ? booking.roomId._id : booking.roomId;
    const overlapping = await Booking.findOne({
      _id: { $ne: data.bookingId },
      roomId: roomId,
      checkOutDate: null,
      checkInDate: { $lte: newCheckOut },
    });

    if (overlapping) {
      throw new Error('Cannot extend stay - room is already booked');
    }

    // Update booking
    const updatedBooking = await Booking.findByIdAndUpdate(
      data.bookingId,
      {
        $set: {
          checkOutDate: newCheckOut,
        },
      },
      { new: true, runValidators: true }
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
    const stayDuration = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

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
};

export default bookingService;

