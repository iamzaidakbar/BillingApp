import { Request, Response } from 'express';
import roomService from '../services/room.service';
import { CreateRoomDTO, UpdateRoomDTO, RoomStatus } from '../../types/hotel.types';

export const roomController = {
  /**
   * POST /api/hotel/rooms/create
   * Create a new room
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as CreateRoomDTO;

      // Validation
      if (!data.roomNumber || typeof data.roomNumber !== 'string' || data.roomNumber.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Room number is required',
        });
        return;
      }

      if (!data.type || !['single', 'double', 'deluxe', 'family'].includes(data.type)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Room type must be one of: single, double, deluxe, family',
        });
        return;
      }

      if (typeof data.pricePerNight !== 'number' || data.pricePerNight < 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Price per night must be a non-negative number',
        });
        return;
      }

      const room = await roomService.create(data);

      res.status(201).json({
        success: true,
        data: room,
        message: 'Room created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create room';
      const statusCode = message.includes('already exists') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/rooms/list
   * Get all rooms
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const rooms = await roomService.getAll();

      res.json({
        success: true,
        data: rooms,
        count: rooms.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch rooms';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PATCH /api/hotel/rooms/:id/status
   * Update room status
   */
  async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['available', 'occupied', 'cleaning', 'maintenance'].includes(status)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Status must be one of: available, occupied, cleaning, maintenance',
        });
        return;
      }

      const room = await roomService.updateStatus(id, status as RoomStatus);

      if (!room) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Room not found',
        });
        return;
      }

      res.json({
        success: true,
        data: room,
        message: 'Room status updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update room status';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/hotel/rooms/:id
   * Update room details
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateRoomDTO;

      const room = await roomService.update(id, data);

      if (!room) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Room not found',
        });
        return;
      }

      res.json({
        success: true,
        data: room,
        message: 'Room updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update room';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/rooms/with-occupants
   * Get all rooms with occupant information
   */
  async getWithOccupants(req: Request, res: Response): Promise<void> {
    try {
      const rooms = await roomService.getAllWithOccupants();

      res.json({
        success: true,
        data: rooms,
        count: rooms.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch rooms with occupants';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default roomController;

