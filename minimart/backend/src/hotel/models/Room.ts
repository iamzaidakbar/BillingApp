import mongoose, { Schema } from 'mongoose';
import { IRoomDocument, RoomType, RoomStatus } from '../../types/hotel.types';

const RoomSchema = new Schema<IRoomDocument>(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Room type is required'],
      enum: {
        values: ['single', 'double', 'deluxe', 'family'],
        message: 'Room type must be one of: single, double, deluxe, family',
      },
    },
    pricePerNight: {
      type: Number,
      required: [true, 'Price per night is required'],
      min: [0, 'Price per night cannot be negative'],
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ['available', 'occupied', 'cleaning', 'maintenance'],
        message: 'Room status must be one of: available, occupied, cleaning, maintenance',
      },
      default: 'available',
    },
    // Audit trail fields
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes (roomNumber already has index: true in schema definition above)
RoomSchema.index({ status: 1 });
RoomSchema.index({ type: 1 });

const Room = mongoose.model<IRoomDocument>('Room', RoomSchema);

export default Room;

