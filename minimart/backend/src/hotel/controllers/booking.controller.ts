import { Request, Response } from 'express';
import bookingService from '../services/booking.service';
import { CheckInDTO, CheckOutDTO } from '../../types/hotel.types';
import auditLogService from '../../services/auditLog.service';
import { AuthRequest } from '../../types/auth.types';
import { getClientIp, getUserAgent } from '../../utils/audit';

export const bookingController = {
  /**
   * POST /api/hotel/bookings/checkin
   * Check-in a customer
   */
  async checkIn(req: Request & AuthRequest, res: Response): Promise<void> {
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
        if (!data.customerData.fullName || !data.customerData.phone) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Customer data must include fullName and phone',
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

      // Audit: hotel check-in
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'hotel_checkin',
            resourceType: 'HotelBooking',
            resourceId: booking._id.toString(),
            changes: {
              after: {
                customerId: booking.customerId,
                roomIds: booking.roomIds || [booking.roomId],
                checkInDate: booking.checkInDate,
                expectedCheckOutAt: booking.expectedCheckOutAt,
                intendedNights: booking.intendedNights,
                baseRoomCharge: booking.baseRoomCharge,
                totalAmount: booking.totalAmount,
              },
            },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('[AUDIT] Failed to log hotel_checkin:', auditError);
        }
      }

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
  async checkOut(req: Request & AuthRequest, res: Response): Promise<void> {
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

      // Capture state before checkout for audit trail
      const beforeBooking = await bookingService.getById(data.bookingId);

      const booking = await bookingService.checkOut(data);

      // Audit: hotel checkout including nights/charges changes
      if (beforeBooking && req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'hotel_checkout',
            resourceType: 'HotelBooking',
            resourceId: booking._id.toString(),
            changes: {
              before: {
                status: beforeBooking.status,
                intendedNights: beforeBooking.intendedNights,
                nightsCharged: beforeBooking.nightsCharged,
                baseRoomCharge: beforeBooking.baseRoomCharge,
                extraCharges: beforeBooking.extraCharges,
                totalAmount: beforeBooking.totalAmount,
                balanceDue: beforeBooking.balanceDue,
                checkOutDate: beforeBooking.checkOutDate,
              },
              after: {
                status: booking.status,
                intendedNights: booking.intendedNights,
                nightsCharged: booking.nightsCharged,
                baseRoomCharge: booking.baseRoomCharge,
                extraCharges: booking.extraCharges,
                totalAmount: booking.totalAmount,
                balanceDue: booking.balanceDue,
                checkOutDate: booking.checkOutDate,
              },
            },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('[AUDIT] Failed to log hotel_checkout:', auditError);
        }
      }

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
   * GET /api/hotel/bookings?status=ACTIVE|CHECKED_OUT|CANCELLED&page=1&limit=25&search=...
   * Get all bookings with optional status filter and pagination
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 25, 1), 200);
      const { status, search, from, to } = req.query;

      const result = await bookingService.getAllPaginated({
        status: status as string | undefined,
        search: (search as string) || undefined,
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
        page,
        limit,
      });

      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch bookings';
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
   * POST /api/hotel/bookings/:id/add-room
   * Attach an additional room to an existing active booking
   */
  async addRoom(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { roomId } = req.body as { roomId?: string };

      if (!roomId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Room ID is required',
        });
        return;
      }

      const booking = await bookingService.addRoomToBooking(id, roomId);

      res.json({
        success: true,
        data: booking,
        message: 'Room added to booking successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add room to booking';
      const statusCode = message.includes('not found') || message.includes('only') || message.includes('already')
        ? 400
        : 500;

      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/hotel/bookings/:id/remove-room
   * Remove a room from an existing active booking (for remaining stay)
   */
  async removeRoom(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { roomId } = req.body as { roomId?: string };

      if (!roomId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Room ID is required',
        });
        return;
      }

      const booking = await bookingService.removeRoomFromBooking(id, roomId);

      res.json({
        success: true,
        data: booking,
        message: 'Room removed from booking successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remove room from booking';
      const statusCode =
        message.includes('not found') ||
        message.includes('only') ||
        message.includes('already') ||
        message.includes('Cannot remove')
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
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
  async adjustStay(req: Request & AuthRequest, res: Response): Promise<void> {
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

      // Capture state before adjustment for audit trail
      const beforeBooking = await bookingService.getById(bookingId);

      const booking = await bookingService.adjustStay({
        bookingId,
        newCheckOutDate: new Date(newCheckOutDate),
      });

      // Audit: nights added/removed via adjust stay
      if (beforeBooking && req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'hotel_adjust_stay',
            resourceType: 'HotelBooking',
            resourceId: booking._id.toString(),
            changes: {
              before: {
                expectedCheckOutAt: beforeBooking.expectedCheckOutAt,
                intendedNights: beforeBooking.intendedNights,
                baseRoomCharge: beforeBooking.baseRoomCharge,
                totalAmount: beforeBooking.totalAmount,
                balanceDue: beforeBooking.balanceDue,
              },
              after: {
                expectedCheckOutAt: booking.expectedCheckOutAt,
                intendedNights: booking.intendedNights,
                baseRoomCharge: booking.baseRoomCharge,
                totalAmount: booking.totalAmount,
                balanceDue: booking.balanceDue,
              },
            },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('[AUDIT] Failed to log hotel_adjust_stay:', auditError);
        }
      }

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

  /**
   * POST /api/hotel/bookings/:id/cancel
   * Cancel a booking (Admin only)
   */
  async cancelBooking(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as any;
      if (!authReq.admin) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Admin authentication required',
        });
        return;
      }

      const { id } = req.params;
      const { reason } = req.body;

      if (!reason || reason.trim().length < 5) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Cancellation reason is required and must be at least 5 characters',
        });
        return;
      }

      const booking = await bookingService.cancelBooking(
        id,
        reason.trim(),
        authReq.admin.adminId
      );

      res.status(200).json({
        success: true,
        data: booking,
        message: 'Booking cancelled successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to cancel booking';
      const statusCode = message.includes('not found') ? 404 : message.includes('already') || message.includes('Cannot') ? 400 : 500;
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/hotel/bookings/:id/edit
   * Edit booking (Admin only)
   */
  async editBooking(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const authReq = req as any;
      if (!authReq.admin) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Admin authentication required',
        });
        return;
      }

      const { id } = req.params;
      const { pricePerNight, nights, extraCharges, customerId, numberOfGuests } = req.body;

      // Validate that at least one field is provided
      if (pricePerNight === undefined && nights === undefined && extraCharges === undefined && !customerId && numberOfGuests === undefined) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'At least one field must be provided: pricePerNight, nights, extraCharges, customerId, or numberOfGuests',
        });
        return;
      }

      // Validate customerId if provided
      if (customerId !== undefined && (typeof customerId !== 'string' || customerId.trim() === '')) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'customerId must be a non-empty string',
        });
        return;
      }

      // Validate numberOfGuests if provided
      if (numberOfGuests !== undefined && (typeof numberOfGuests !== 'number' || numberOfGuests < 1)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'numberOfGuests must be a number and at least 1',
        });
        return;
      }

      // Validate values
      if (pricePerNight !== undefined && (typeof pricePerNight !== 'number' || pricePerNight < 0)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'pricePerNight must be a non-negative number',
        });
        return;
      }

      if (nights !== undefined && (typeof nights !== 'number' || nights < 1)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'nights must be at least 1',
        });
        return;
      }

      if (extraCharges !== undefined && typeof extraCharges !== 'number') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'extraCharges must be a number',
        });
        return;
      }

      // Capture state before manual edit (extra charges / nights changes)
      const beforeBooking = await bookingService.getById(id);

      const booking = await bookingService.editBooking(id, {
        pricePerNight,
        nights,
        extraCharges,
        customerId,
        numberOfGuests,
      });

      // Audit: manual booking edits (e.g. extra charges, nights changes)
      if (beforeBooking && req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'hotel_edit_booking',
            resourceType: 'HotelBooking',
            resourceId: booking._id.toString(),
            changes: {
              before: {
                intendedNights: beforeBooking.intendedNights,
                baseRoomCharge: beforeBooking.baseRoomCharge,
                extraCharges: beforeBooking.extraCharges,
                totalAmount: beforeBooking.totalAmount,
                balanceDue: beforeBooking.balanceDue,
              },
              after: {
                intendedNights: booking.intendedNights,
                baseRoomCharge: booking.baseRoomCharge,
                extraCharges: booking.extraCharges,
                totalAmount: booking.totalAmount,
                balanceDue: booking.balanceDue,
                input: {
                  pricePerNight,
                  nights,
                  extraCharges,
                },
              },
            },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('[AUDIT] Failed to log hotel_edit_booking:', auditError);
        }
      }

      res.status(200).json({
        success: true,
        data: booking,
        message: 'Booking updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to edit booking';
      const statusCode = message.includes('not found') ? 404 : 500;
      res.status(statusCode).json({
        success: false,
        error: statusCode === 404 ? 'Not Found' : 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/hotel/bookings/:id/early-checkout
   * Early checkout - Adjust room charges based on actual stay duration
   */
  async earlyCheckout(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Booking ID is required',
        });
        return;
      }

      // Capture state before early checkout
      const beforeBooking = await bookingService.getById(id);

      const booking = await bookingService.earlyCheckout(id);

      // Audit: urgent / early checkout with charge adjustments
      if (beforeBooking && req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'hotel_early_checkout',
            resourceType: 'HotelBooking',
            resourceId: booking._id.toString(),
            changes: {
              before: {
                intendedNights: beforeBooking.intendedNights,
                actualNightsStayed: beforeBooking.actualNightsStayed,
                baseRoomCharge: beforeBooking.baseRoomCharge,
                posCharges: beforeBooking.posCharges,
                totalAmount: beforeBooking.totalAmount,
                amountPaid: beforeBooking.amountPaid,
                balanceDue: beforeBooking.balanceDue,
                paymentStatus: beforeBooking.paymentStatus,
              },
              after: {
                intendedNights: booking.intendedNights,
                actualNightsStayed: booking.actualNightsStayed,
                baseRoomCharge: booking.baseRoomCharge,
                posCharges: booking.posCharges,
                totalAmount: booking.totalAmount,
                amountPaid: booking.amountPaid,
                balanceDue: booking.balanceDue,
                paymentStatus: booking.paymentStatus,
              },
            },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('[AUDIT] Failed to log hotel_early_checkout:', auditError);
        }
      }

      res.status(200).json({
        success: true,
        data: booking,
        message: 'Early checkout charges adjusted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to process early checkout';
      const statusCode = message.includes('not found') || message.includes('already') || message.includes('only') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },
};

export default bookingController;

