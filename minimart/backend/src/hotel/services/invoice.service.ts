import Booking from '../models/Booking';
import { IBookingDocument } from '../../types/hotel.types';
import ledgerHelper from '../utils/ledger.helper';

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
    miniMartTotal: number;
    grandTotal: number;
  };
  ledger: {
    entries: Array<{
      date: Date;
      type: 'charge' | 'payment' | 'refund';
      description: string;
      amount: number;
      method?: string;
      balanceAfter: number;
    }>;
    totalCharges: number;
    totalPayments: number;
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
      .lean() as unknown as IBookingDocument & {
        customerId: any;
        roomId: any;
      };

    if (!booking) {
      throw new Error('Booking not found');
    }

    // Calculate nights
    const checkInDate = new Date(booking.checkInDate);
    const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const numberOfNights = Math.max(1, diffDays);

    // Room charges (single entry for the stay)
    const roomCharges = [
      {
        date: checkInDate,
        nights: numberOfNights,
        pricePerNight: booking.roomId.pricePerNight,
        total: numberOfNights * booking.roomId.pricePerNight,
      },
    ];

    // MiniMart charges (from roomCharges array)
    const miniMartCharges = (booking.roomCharges || []).map((charge) => ({
      customerName: charge.customerName,
      date: new Date(charge.date),
      items: charge.items,
      total: charge.total,
    }));

    // Totals
    const roomTotal = numberOfNights * booking.roomId.pricePerNight;
    const miniMartTotal = booking.miniMartTotal || 0;
    const grandTotal = roomTotal + miniMartTotal;

    // Calculate ledger summary
    const ledger = booking.ledger || [];
    const totalCharges = ledger
      .filter((entry: any) => entry.type === 'charge')
      .reduce((sum: number, entry: any) => sum + Math.abs(entry.amount), 0);
    const totalPayments = ledger
      .filter((entry: any) => entry.type === 'payment')
      .reduce((sum: number, entry: any) => sum + Math.abs(entry.amount), 0);
    const balanceDue = ledgerHelper.calculateBalanceFromLedger(ledger);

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
        roomNumber: booking.roomId.roomNumber,
        type: booking.roomId.type,
        pricePerNight: booking.roomId.pricePerNight,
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
        miniMartTotal,
        grandTotal,
      },
      ledger: {
        entries: ledger.map((entry: any) => ({
          date: new Date(entry.date),
          type: entry.type,
          description: entry.description,
          amount: entry.amount,
          method: entry.method,
          balanceAfter: entry.balanceAfter,
        })),
        totalCharges,
        totalPayments,
        balanceDue,
      },
    };
  },
};

export default invoiceService;

