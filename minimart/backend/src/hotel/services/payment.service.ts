import HotelPayment from '../models/HotelPayment';
import Booking from '../models/Booking';
import Room from '../models/Room';
import { IHotelPaymentDocument, CreateHotelPaymentDTO, PaymentStatus } from '../../types/hotel.types';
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

    // Get current booking to calculate new totals
    const currentBooking = await Booking.findById(data.bookingId);
    if (!currentBooking) {
      throw new Error('Booking not found after payment');
    }

    // Update booking using simple financial model
    const newAmountPaid = (currentBooking.amountPaid || 0) + data.amount;
    const newBalanceDue = currentBooking.totalAmount - newAmountPaid;

    // Calculate payment status
    let paymentStatus: PaymentStatus = 'unpaid';
    if (newAmountPaid >= currentBooking.totalAmount && newAmountPaid > 0) {
      paymentStatus = 'paid';
    } else if (newAmountPaid > 0) {
      paymentStatus = 'partial';
    }

    // Update booking
    await Booking.findByIdAndUpdate(data.bookingId, {
      $set: {
        amountPaid: newAmountPaid,
        balanceDue: Math.max(0, newBalanceDue),
        paymentStatus,
      },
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

