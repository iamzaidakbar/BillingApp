import HotelPayment from '../models/HotelPayment';
import Booking from '../models/Booking';
import { IHotelPaymentDocument, CreateHotelPaymentDTO, PaymentStatus } from '../../types/hotel.types';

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

    // Calculate total paid amount
    const allPayments = await HotelPayment.find({ bookingId: data.bookingId });
    const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);

    // Update booking payment status
    let paymentStatus: PaymentStatus = 'unpaid';
    if (totalPaid >= booking.totalAmount) {
      paymentStatus = 'paid';
    } else if (totalPaid > 0) {
      paymentStatus = 'partial';
    }

    await Booking.findByIdAndUpdate(data.bookingId, {
      $set: { paymentStatus },
    });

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

