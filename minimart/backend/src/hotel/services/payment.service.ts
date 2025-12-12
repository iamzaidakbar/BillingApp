import HotelPayment from '../models/HotelPayment';
import Booking from '../models/Booking';
import Room from '../models/Room';
import { IHotelPaymentDocument, CreateHotelPaymentDTO, PaymentStatus } from '../../types/hotel.types';
import ledgerHelper from '../utils/ledger.helper';
import customerService from './customer.service';

export const paymentService = {
  /**
   * Get all payments for a booking
   */
  async getByBookingId(bookingId: string): Promise<IHotelPaymentDocument[]> {
    return HotelPayment.find({ bookingId })
      .sort({ createdAt: -1 })
      .lean() as unknown as Promise<IHotelPaymentDocument[]>;
  },

  /**
   * Add payment to a booking
   */
  async addPayment(data: CreateHotelPaymentDTO): Promise<IHotelPaymentDocument> {
    // Validate booking exists
    const booking = await Booking.findById(data.bookingId);
    if (!booking) {
      throw new Error('Booking not found');
    }

    // Validate amount
    if (data.amount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }

    // Create payment
    const payment = new HotelPayment(data);
    const savedPayment = await payment.save();

    // Add payment to ledger
    await ledgerHelper.addPaymentToLedger(
      data.bookingId,
      data.amount,
      data.method,
      undefined // notes can be added later if needed
    );

    // Get updated booking to check balance
    const updatedBooking = await Booking.findById(data.bookingId);
    if (!updatedBooking) {
      throw new Error('Booking not found after payment');
    }

    // Calculate balance from ledger
    const currentBalance = ledgerHelper.calculateBalanceFromLedger(updatedBooking.ledger || []);

    // Update payment status based on balance
    let paymentStatus: PaymentStatus = 'unpaid';
    if (currentBalance <= 0) {
      paymentStatus = 'paid';
    } else {
      // Check if any payments were made
      const hasPayments = updatedBooking.ledger?.some((entry: any) => entry.type === 'payment');
      paymentStatus = hasPayments ? 'partial' : 'unpaid';
    }

    // Update booking payment status
    await Booking.findByIdAndUpdate(data.bookingId, {
      $set: { paymentStatus },
    });

    // Update customer's totalSpent if booking is completed
    const completedBooking = await Booking.findById(data.bookingId).lean();
    if (completedBooking && (completedBooking as any).checkOutDate) {
      const customerId = typeof (completedBooking as any).customerId === 'object' 
        ? (completedBooking as any).customerId._id 
        : (completedBooking as any).customerId;
      if (customerId) {
        await customerService.updateTotalSpent(customerId.toString());
      }
    }

    return savedPayment;
  },

  /**
   * Get total paid amount for a booking
   */
  async getTotalPaid(bookingId: string): Promise<number> {
    const payments = await HotelPayment.find({ bookingId });
    return payments.reduce((sum, p) => sum + p.amount, 0);
  },
};

export default paymentService;

