import Booking from '../models/Booking';
import { IBookingDocument } from '../../types/hotel.types';

export interface InvoiceData {
  hotelInfo: {
    name: string;
    address: string;
    phone: string;
  };
  shopInfo: {
    name: string;
    address: string;
    phone: string;
  };
  booking: {
    bookingId: string;
    checkInDate: Date;
    checkOutDate: Date | null;
    numberOfNights: number;
    reasonForVisit?: string;
    numberOfGuests: number;
  };
  room: {
    roomNumber: string;
    type: string;
    pricePerNight: number;
  };
  customer: {
    fullName: string;
    phone: string;
    adhaarNumber: string;
    address?: string;
  };
  roomCharges: Array<{
    date: Date;
    nights: number;
    pricePerNight: number;
    total: number;
  }>;
  miniMartCharges: Array<{
    customerName: string;
    date: Date;
    items: Array<{
      name: string;
      qty: number;
      price: number;
      total: number;
    }>;
    total: number;
  }>;
  totals: {
    roomTotal: number;
    discount?: number; // Total discount applied
    posCharges: number;
    extraCharges: number;
    grandTotal: number;
  };
  payments: {
    totalPaid: number;
    balanceDue: number;
  };
}

export const invoiceService = {
  /**
   * Generate invoice data for a booking
   */
  async getInvoiceData(bookingId: string): Promise<InvoiceData> {
    const booking = await Booking.findById(bookingId)
      .populate('customerId')
      .populate('roomId')
      .populate('roomIds')
      .lean() as unknown as IBookingDocument & {
        customerId: any;
        roomId: any;
        roomIds?: any[];
      };

    if (!booking) {
      throw new Error('Booking not found');
    }

    // Calculate nights
    const checkInDate = new Date(booking.checkInDate);
    const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const numberOfNights = Math.max(1, diffDays);

    // Room charges (support multi-room bookings)
    const populatedRooms: any[] = Array.isArray(booking.roomIds) && booking.roomIds.length > 0
      ? booking.roomIds
      : booking.roomId
      ? [booking.roomId]
      : [];

    const roomCharges = populatedRooms.map((room) => ({
        date: checkInDate,
        nights: numberOfNights,
      pricePerNight: room.pricePerNight,
      total: numberOfNights * room.pricePerNight,
    }));

    // MiniMart charges (from roomCharges array)
    const miniMartCharges = (booking.roomCharges || []).map((charge) => ({
      customerName: charge.customerName,
      date: new Date(charge.date),
      items: charge.items,
      total: charge.total,
    }));

    // Totals
    // Use simple financial model
    const roomTotal = booking.baseRoomCharge || 0;
    const discount = booking.discount || 0;
    // Calculate total discount: discount per room per night × nights × number of rooms
    const numberOfRooms = populatedRooms.length || 1;
    const totalDiscount = discount * numberOfNights * numberOfRooms;
    const posCharges = booking.posCharges || 0;
    const extraCharges = booking.extraCharges || 0;
    const grandTotal = booking.totalAmount || 0;

    // Calculate summary from simple financial model
    const totalCharges = roomTotal + posCharges + extraCharges;
    const totalPaid = booking.amountPaid || 0;
    const balanceDue = booking.balanceDue || 0;

    return {
      hotelInfo: {
        name: 'Rumz Residency',
        address: 'Khayam Colony, Srinagar, JK - 190001',
        phone: '+91 9149419443',
      },
      shopInfo: {
        name: 'Desi Zaika',
        address: 'Khayam Colony, Srinagar, JK - 190001',
        phone: '+91 9149419443',
      },
      booking: {
        bookingId: booking._id.toString(),
        checkInDate: checkInDate,
        checkOutDate: booking.checkOutDate ? new Date(booking.checkOutDate) : null,
        numberOfNights,
        reasonForVisit: booking.reasonForVisit,
        numberOfGuests: booking.numberOfGuests,
      },
      room: {
        // For backward compatibility, keep a primary room representation
        roomNumber: populatedRooms[0]?.roomNumber || booking.roomId?.roomNumber,
        type: populatedRooms[0]?.type || booking.roomId?.type,
        pricePerNight: populatedRooms[0]?.pricePerNight || booking.roomId?.pricePerNight,
      },
      customer: {
        fullName: booking.customerId.fullName,
        phone: booking.customerId.phone,
        adhaarNumber: booking.customerId.adhaarNumber,
        address: booking.customerId.address,
      },
      roomCharges,
      miniMartCharges,
      totals: {
        roomTotal,
        discount: totalDiscount > 0 ? totalDiscount : undefined,
        posCharges,
        extraCharges,
        grandTotal,
      },
      payments: {
        totalPaid,
        balanceDue,
      },
    };
  },
};

export default invoiceService;

