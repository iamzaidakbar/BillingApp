import { Types } from 'mongoose';
import Booking from '../models/Booking';
import AuditLog, { AuditActionType, AuditEntityType } from '../../models/AuditLog';
import Room from '../models/Room';
import ledgerHelper from '../utils/ledger.helper';

interface OverrideLedgerDTO {
  bookingId: string;
  ledgerEntryId: string;
  newAmount: number;
  reason: string;
}

interface OverrideRoomRateDTO {
  bookingId: string;
  newPricePerNight: number;
  reason: string;
}

interface OverridePaymentStatusDTO {
  bookingId: string;
  newStatus: 'paid' | 'unpaid' | 'partial';
  reason: string;
}

interface OverrideContext {
  performedBy: string;
  ipAddress?: string;
}

export const overrideService = {
  /**
   * Override a ledger entry amount
   */
  async overrideLedgerEntry(
    data: OverrideLedgerDTO,
    context: OverrideContext
  ): Promise<any> {
    const booking = await Booking.findById(data.bookingId);
    if (!booking) {
      throw new Error('Booking not found');
    }

    const ledger = booking.ledger || [];
    const entryIndex = ledger.findIndex(
      (entry: any) => entry._id?.toString() === data.ledgerEntryId
    );

    if (entryIndex === -1) {
      throw new Error('Ledger entry not found');
    }

    const entry = ledger[entryIndex];
    const beforeSnapshot = {
      amount: entry.amount,
      description: entry.description,
      type: entry.type,
    };

    // Calculate difference
    const difference = data.newAmount - entry.amount;

    // Update ledger entry
    ledger[entryIndex].amount = data.newAmount;
    ledger[entryIndex].isManuallyOverridden = true;
    ledger[entryIndex].overrideReason = data.reason;

    // Recalculate balanceAfter for all entries after this one
    let runningBalance = 0;
    for (let i = 0; i < ledger.length; i++) {
      if (i < entryIndex) {
        runningBalance += ledger[i].amount;
      } else if (i === entryIndex) {
        runningBalance += ledger[i].amount;
        ledger[i].balanceAfter = runningBalance;
      } else {
        runningBalance += ledger[i].amount;
        ledger[i].balanceAfter = runningBalance;
      }
    }

    // Update booking totalAmount
    booking.totalAmount = (booking.totalAmount || 0) + difference;
    booking.hasManualOverride = true;

    await booking.save();

    const afterSnapshot = {
      amount: ledger[entryIndex].amount,
      description: ledger[entryIndex].description,
      type: ledger[entryIndex].type,
      isManuallyOverridden: true,
      overrideReason: data.reason,
    };

    // Create audit log
    await AuditLog.create({
      actionType: 'LEDGER_OVERRIDE',
      entityType: 'ledger',
      entityId: new Types.ObjectId(data.ledgerEntryId),
      bookingId: new Types.ObjectId(data.bookingId),
      before: beforeSnapshot,
      after: afterSnapshot,
      reason: data.reason,
      performedBy: new Types.ObjectId(context.performedBy),
      performedAt: new Date(),
      ipAddress: context.ipAddress,
    });

    return booking.populate([
      { path: 'customerId', select: 'fullName phone email adhaarNumber' },
      { path: 'roomId', select: 'roomNumber type pricePerNight' },
    ]);
  },

  /**
   * Override room rate for a booking
   */
  async overrideRoomRate(
    data: OverrideRoomRateDTO,
    context: OverrideContext
  ): Promise<any> {
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as any;

    if (!booking) {
      throw new Error('Booking not found');
    }

    const room = await Room.findById(booking.roomId._id || booking.roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    const beforeSnapshot = {
      pricePerNight: room.pricePerNight,
      bookingTotalAmount: booking.totalAmount,
    };

    // Update room price (this affects future charges, not past ones)
    // For past charges, we need to recalculate based on new rate
    const oldPrice = room.pricePerNight;
    const newPrice = data.newPricePerNight;

    // Update room price
    room.pricePerNight = newPrice;
    await room.save();

    // Recalculate booking total if there are nightly charges
    const nightsCharged = booking.nightsCharged || 0;
    if (nightsCharged > 0) {
      const priceDifference = newPrice - oldPrice;
      const totalDifference = nightsCharged * priceDifference;

      // Update ledger entries that are nightly charges
      const updatedBooking = await Booking.findById(data.bookingId);
      if (updatedBooking && updatedBooking.ledger) {
        let runningBalance = 0;
        for (let i = 0; i < updatedBooking.ledger.length; i++) {
          const entry = updatedBooking.ledger[i];
          if (
            entry.type === 'charge' &&
            entry.description.includes('Nightly Room Charge')
          ) {
            const oldAmount = entry.amount;
            entry.amount = newPrice;
            entry.isManuallyOverridden = true;
            entry.overrideReason = data.reason;
            runningBalance += entry.amount;
            entry.balanceAfter = runningBalance;
          } else {
            runningBalance += entry.amount;
            entry.balanceAfter = runningBalance;
          }
        }

        updatedBooking.totalAmount = (updatedBooking.totalAmount || 0) + totalDifference;
        updatedBooking.hasManualOverride = true;
        await updatedBooking.save();
      }
    }

    const afterSnapshot = {
      pricePerNight: newPrice,
      bookingTotalAmount: booking.totalAmount + (nightsCharged * (newPrice - oldPrice)),
    };

    // Create audit log
    await AuditLog.create({
      actionType: 'RATE_CHANGE',
      entityType: 'booking',
      entityId: new Types.ObjectId(data.bookingId),
      bookingId: new Types.ObjectId(data.bookingId),
      before: beforeSnapshot,
      after: afterSnapshot,
      reason: data.reason,
      performedBy: new Types.ObjectId(context.performedBy),
      performedAt: new Date(),
      ipAddress: context.ipAddress,
    });

    return Booking.findById(data.bookingId).populate([
      { path: 'customerId', select: 'fullName phone email adhaarNumber' },
      { path: 'roomId', select: 'roomNumber type pricePerNight' },
    ]);
  },

  /**
   * Force checkout a booking
   */
  async forceCheckout(
    bookingId: string,
    reason: string,
    context: OverrideContext
  ): Promise<any> {
    const booking = await Booking.findById(bookingId)
      .populate('roomId')
      .lean() as any;

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.checkOutDate) {
      throw new Error('Booking already checked out');
    }

    const beforeSnapshot = {
      checkOutDate: null,
      status: 'active',
      totalAmount: booking.totalAmount,
    };

    const checkOutDate = new Date();

    // Update booking
    await Booking.findByIdAndUpdate(bookingId, {
      checkOutDate,
      hasManualOverride: true,
    });

    // Update room status
    const roomId = booking.roomId._id || booking.roomId;
    await Room.findByIdAndUpdate(roomId, { status: 'cleaning' });

    const afterSnapshot = {
      checkOutDate,
      status: 'completed',
      totalAmount: booking.totalAmount,
    };

    // Create audit log
    await AuditLog.create({
      actionType: 'FORCE_CHECKOUT',
      entityType: 'booking',
      entityId: new Types.ObjectId(bookingId),
      bookingId: new Types.ObjectId(bookingId),
      before: beforeSnapshot,
      after: afterSnapshot,
      reason,
      performedBy: new Types.ObjectId(context.performedBy),
      performedAt: new Date(),
      ipAddress: context.ipAddress,
    });

    return Booking.findById(bookingId).populate([
      { path: 'customerId', select: 'fullName phone email adhaarNumber' },
      { path: 'roomId', select: 'roomNumber type pricePerNight' },
    ]);
  },

  /**
   * Override payment status
   */
  async overridePaymentStatus(
    data: OverridePaymentStatusDTO,
    context: OverrideContext
  ): Promise<any> {
    const booking = await Booking.findById(data.bookingId);
    if (!booking) {
      throw new Error('Booking not found');
    }

    const beforeSnapshot = {
      paymentStatus: booking.paymentStatus,
    };

    booking.paymentStatus = data.newStatus;
    booking.hasManualOverride = true;
    await booking.save();

    const afterSnapshot = {
      paymentStatus: data.newStatus,
    };

    // Create audit log
    await AuditLog.create({
      actionType: 'PAYMENT_STATUS_OVERRIDE',
      entityType: 'booking',
      entityId: new Types.ObjectId(data.bookingId),
      bookingId: new Types.ObjectId(data.bookingId),
      before: beforeSnapshot,
      after: afterSnapshot,
      reason: data.reason,
      performedBy: new Types.ObjectId(context.performedBy),
      performedAt: new Date(),
      ipAddress: context.ipAddress,
    });

    return booking.populate([
      { path: 'customerId', select: 'fullName phone email adhaarNumber' },
      { path: 'roomId', select: 'roomNumber type pricePerNight' },
    ]);
  },
};

export default overrideService;

