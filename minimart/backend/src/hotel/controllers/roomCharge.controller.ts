import { Request, Response } from 'express';
import roomChargeService from '../services/roomCharge.service';
import { AddRoomChargeDTO } from '../../types/hotel.types';

export const roomChargeController = {
  /**
   * POST /api/hotel/bookings/add-room-charge
   * Add a POS sale as a room charge to an active booking
   */
  async addRoomCharge(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as AddRoomChargeDTO;

      // Validation
      if (!data.bookingId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Booking ID is required',
        });
        return;
      }

      if (!data.customerName || typeof data.customerName !== 'string' || data.customerName.trim().length < 2) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Customer name is required and must be at least 2 characters',
        });
        return;
      }

      if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Items array is required and must not be empty',
        });
        return;
      }

      // Validate each item
      for (const item of data.items) {
        if (!item.name || typeof item.name !== 'string') {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Each item must have a name',
          });
          return;
        }

        if (typeof item.qty !== 'number' || item.qty < 1) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Each item must have a quantity of at least 1',
          });
          return;
        }

        if (typeof item.price !== 'number' || item.price < 0) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Each item must have a valid price',
          });
          return;
        }

        if (typeof item.total !== 'number' || item.total < 0) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Each item must have a valid total',
          });
          return;
        }
      }

      if (typeof data.total !== 'number' || data.total <= 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Total must be a positive number',
        });
        return;
      }

      const booking = await roomChargeService.addRoomCharge(data);

      res.status(201).json({
        success: true,
        data: booking,
        message: 'Room charge added successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add room charge';
      const statusCode =
        message.includes('not found') ||
        message.includes('required') ||
        message.includes('Insufficient') ||
        message.includes('completed')
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },
};

export default roomChargeController;

