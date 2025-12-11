import { Request, Response } from 'express';
import paymentService from '../services/payment.service';
import { CreateHotelPaymentDTO } from '../../types/hotel.types';

export const paymentController = {
  /**
   * POST /api/hotel/payments/add
   * Add payment to a booking
   */
  async add(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as CreateHotelPaymentDTO;

      // Validation
      if (!data.bookingId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Booking ID is required',
        });
        return;
      }

      if (!data.method || !['cash', 'upi', 'card'].includes(data.method)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Payment method must be one of: cash, upi, card',
        });
        return;
      }

      if (typeof data.amount !== 'number' || data.amount <= 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Payment amount must be greater than 0',
        });
        return;
      }

      const payment = await paymentService.addPayment(data);

      res.status(201).json({
        success: true,
        data: payment,
        message: 'Payment added successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add payment';
      const statusCode = message.includes('not found') || message.includes('must') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/payments/for-booking/:bookingId
   * Get all payments for a booking
   */
  async getByBookingId(req: Request, res: Response): Promise<void> {
    try {
      const { bookingId } = req.params;
      const payments = await paymentService.getByBookingId(bookingId);
      const totalPaid = await paymentService.getTotalPaid(bookingId);

      res.json({
        success: true,
        data: {
          payments,
          totalPaid,
        },
        count: payments.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch payments';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default paymentController;

