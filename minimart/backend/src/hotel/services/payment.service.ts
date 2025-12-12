import HotelPayment from '../models/HotelPayment';
import Booking from '../models/Booking';
import Room from '../models/Room';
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

    // Calculate grand total (roomTotal + miniMartTotal)
    const checkInDate = new Date(booking.checkInDate);
    const checkOutDate = booking.checkOutDate ? new Date(booking.checkOutDate) : new Date();
    const diffTime = checkOutDate.getTime() - checkInDate.getTime();
    const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    
    const room = await Room.findById(booking.roomId);
    const roomPricePerNight = room?.pricePerNight || 0;
    const roomTotal = nights * roomPricePerNight;
    const miniMartTotal = booking.miniMartTotal || 0;
    const grandTotal = roomTotal + miniMartTotal;

    // Update booking payment status based on grandTotal
    let paymentStatus: PaymentStatus = 'unpaid';
    if (totalPaid >= grandTotal) {
      paymentStatus = 'paid';
    } else if (totalPaid > 0) {
      paymentStatus = 'partial';
    }

    // Update booking with payment status and ensure totalAmount is correct
    await Booking.findByIdAndUpdate(data.bookingId, {
      $set: { 
        paymentStatus,
        totalAmount: grandTotal, // Ensure totalAmount matches grandTotal
      },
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

