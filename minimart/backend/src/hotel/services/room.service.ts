import Room from '../models/Room';
import Booking from '../models/Booking';
import { IRoomDocument, CreateRoomDTO, UpdateRoomDTO, RoomStatus } from '../../types/hotel.types';

export const roomService = {
  /**
   * Get all rooms
   */
  async getAll(): Promise<IRoomDocument[]> {
    return Room.find().sort({ roomNumber: 1 }).lean() as unknown as Promise<IRoomDocument[]>;
  },

  /**
   * Get room by ID
   */
  async getById(id: string): Promise<IRoomDocument | null> {
    return Room.findById(id).lean() as unknown as Promise<IRoomDocument | null>;
  },

  /**
   * Get available rooms
   */
  async getAvailable(): Promise<IRoomDocument[]> {
    return Room.find({ status: 'available' }).sort({ roomNumber: 1 }).lean() as unknown as Promise<IRoomDocument[]>;
  },

  /**
   * Get rooms by status
   */
  async getByStatus(status: RoomStatus): Promise<IRoomDocument[]> {
    return Room.find({ status }).sort({ roomNumber: 1 }).lean() as unknown as Promise<IRoomDocument[]>;
  },

  /**
   * Create a new room
   */
  async create(data: CreateRoomDTO): Promise<IRoomDocument> {
    // Check for duplicate room number
    const existing = await Room.findOne({ roomNumber: data.roomNumber.toUpperCase() });
    if (existing) {
      throw new Error('Room with this number already exists');
    }

    const room = new Room({
      ...data,
      roomNumber: data.roomNumber.toUpperCase(),
      status: data.status || 'available',
    });
    return room.save();
  },

  /**
   * Update room by ID
   */
  async update(id: string, data: UpdateRoomDTO): Promise<IRoomDocument | null> {
    const updateData: any = { ...data };
    
    if (data.roomNumber) {
      updateData.roomNumber = data.roomNumber.toUpperCase();
    }

    return Room.findByIdAndUpdate(id, { $set: updateData }, { new: true, runValidators: true });
  },

  /**
   * Update room status
   */
  async updateStatus(id: string, status: RoomStatus): Promise<IRoomDocument | null> {
    return Room.findByIdAndUpdate(id, { $set: { status } }, { new: true, runValidators: true });
  },

  /**
   * Get all rooms with occupant information
   */
  async getAllWithOccupants(): Promise<Array<IRoomDocument & { occupant: { fullName: string; bookingId: string } | null }>> {
    const rooms = await Room.find().sort({ roomNumber: 1 }).lean() as unknown as IRoomDocument[];

    // For each room, find active booking if occupied
    const roomsWithOccupants = await Promise.all(
      rooms.map(async (room) => {
        let occupant: { fullName: string; bookingId: string } | null = null;

        if (room.status === 'occupied') {
          const activeBooking = await Booking.findOne({
            checkOutDate: null,
            cancelledAt: null,
            status: { $ne: 'CANCELLED' },
            $or: [
              { roomId: room._id },
              { roomIds: room._id },
            ],
          })
            .populate('customerId', 'fullName')
            .lean() as any;

          if (activeBooking && activeBooking.customerId) {
            occupant = {
              fullName: activeBooking.customerId.fullName || 'Unknown',
              bookingId: activeBooking._id.toString(),
            };
          }
        }

        return {
          ...room,
          occupant,
        } as IRoomDocument & { occupant: { fullName: string; bookingId: string } | null };
      })
    );

    return roomsWithOccupants as Array<IRoomDocument & { occupant: { fullName: string; bookingId: string } | null }>;
  },
};

export default roomService;

