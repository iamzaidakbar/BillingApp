import { Request, Response } from 'express';
import bookingService from '../services/booking.service';
import { CheckInDTO, CheckOutDTO } from '../../types/hotel.types';

export const bookingController = {
  /**
   * POST /api/hotel/bookings/checkin
   * Check-in a customer
   */
  async checkIn(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as CheckInDTO;

      // Validation
      if (!data.roomId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Room ID is required',
        });
        return;
      }

      if (!data.customerId && !data.customerData) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Either customerId or customerData must be provided',
        });
        return;
      }

      if (data.customerData) {
        if (!data.customerData.fullName || !data.customerData.phone || !data.customerData.adhaarNumber) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Customer data must include fullName, phone, and adhaarNumber',
          });
          return;
        }
      }

      if (typeof data.numberOfGuests !== 'number' || data.numberOfGuests < 1) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Number of guests must be at least 1',
        });
        return;
      }

      if (!data.idProofType || !['adhaar', 'voter', 'license'].includes(data.idProofType)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'ID proof type must be one of: adhaar, voter, license',
        });
        return;
      }

      if (!data.idProofNumber || typeof data.idProofNumber !== 'string') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'ID proof number is required',
        });
        return;
      }

      const booking = await bookingService.checkIn(data);

      res.status(201).json({
        success: true,
        data: booking,
        message: 'Check-in successful',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to check in';
      const statusCode = message.includes('not found') || message.includes('already') || message.includes('must') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/hotel/bookings/checkout
   * Check-out a customer
   */
  async checkOut(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as CheckOutDTO;

      if (!data.bookingId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Booking ID is required',
        });
        return;
      }

      const booking = await bookingService.checkOut(data);

      res.json({
        success: true,
        data: booking,
        message: 'Check-out successful',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to check out';
      const statusCode = message.includes('not found') || message.includes('already') || message.includes('cannot') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/bookings/active
   * Get active bookings
   */
  async getActive(req: Request, res: Response): Promise<void> {
    try {
      const bookings = await bookingService.getActive();

      res.json({
        success: true,
        data: bookings,
        count: bookings.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch active bookings';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/bookings/history
   * Get booking history
   */
  async getHistory(req: Request, res: Response): Promise<void> {
    try {
      const bookings = await bookingService.getHistory();

      res.json({
        success: true,
        data: bookings,
        count: bookings.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch booking history';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/bookings/:id
   * Get booking by ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const booking = await bookingService.getById(id);

      if (!booking) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Booking not found',
        });
        return;
      }

      res.json({
        success: true,
        data: booking,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch booking';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/bookings/:id/invoice
   * Get invoice data for a booking
   */
  async getInvoice(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const invoiceService = (await import('../services/invoice.service')).default;
      const invoiceData = await invoiceService.getInvoiceData(id);

      res.json({
        success: true,
        data: invoiceData,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch invoice';
      const statusCode = message.includes('not found') ? 404 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 404 ? 'Not Found' : 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/hotel/bookings/reschedule
   * Reschedule a booking
   */
  async reschedule(req: Request, res: Response): Promise<void> {
    try {
      const { bookingId, newCheckInDate, newCheckOutDate } = req.body;

      if (!bookingId || !newCheckInDate) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'bookingId and newCheckInDate are required',
        });
        return;
      }

      const booking = await bookingService.reschedule({
        bookingId,
        newCheckInDate: new Date(newCheckInDate),
        newCheckOutDate: newCheckOutDate ? new Date(newCheckOutDate) : undefined,
      });

      res.json({
        success: true,
        data: booking,
        message: 'Booking rescheduled successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reschedule booking';
      const statusCode = message.includes('not found') || message.includes('already booked') || message.includes('must be') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/hotel/bookings/adjust-stay
   * Adjust booking stay (extend or reduce)
   */
  async adjustStay(req: Request, res: Response): Promise<void> {
    try {
      const { bookingId, newCheckOutDate } = req.body;

      if (!bookingId || !newCheckOutDate) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'bookingId and newCheckOutDate are required',
        });
        return;
      }

      const booking = await bookingService.adjustStay({
        bookingId,
        newCheckOutDate: new Date(newCheckOutDate),
      });

      res.json({
        success: true,
        data: booking,
        message: 'Stay adjusted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to adjust stay';
      const statusCode = message.includes('not found') || message.includes('already booked') || message.includes('must be') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/hotel/bookings/:id/add-payment
   * Add payment to a booking (pre-payment)
   */
  async addPayment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { amount, method, notes } = req.body;

      if (!amount || typeof amount !== 'number' || amount <= 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Payment amount must be greater than 0',
        });
        return;
      }

      if (!method || !['cash', 'upi', 'card'].includes(method)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Payment method must be one of: cash, upi, card',
        });
        return;
      }

      const paymentService = (await import('../services/payment.service')).default;
      const payment = await paymentService.addPayment({
        bookingId: id,
        amount,
        method,
      });

      // Fetch updated booking
      const updatedBooking = await bookingService.getById(id);

      res.json({
        success: true,
        data: {
          payment,
          booking: updatedBooking,
        },
        message: 'Payment recorded successfully',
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
   * POST /api/hotel/bookings/:id/rate-stay
   * Rate a guest stay and save to customer data
   */
  async rateStay(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { stars, notes } = req.body;

      if (!stars || typeof stars !== 'number' || stars < 1 || stars > 5) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Stars must be a number between 1 and 5',
        });
        return;
      }

      const booking = await bookingService.rateStay(id, { stars, notes });

      res.json({
        success: true,
        data: {
          booking,
        },
        message: 'Stay rating saved successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to rate stay';
      const statusCode = message.includes('not found') || message.includes('must') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },
};

export default bookingController;

