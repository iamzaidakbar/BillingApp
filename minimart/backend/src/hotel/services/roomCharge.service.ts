import Booking from '../models/Booking';
import Item from '../../models/Item';
import itemService from '../../services/item.service';
import { AddRoomChargeDTO } from '../../types/hotel.types';
import { IBookingDocument } from '../../types/hotel.types';

export const roomChargeService = {
  /**
   * Add a room charge (POS sale charged to booking)
   */
  async addRoomCharge(data: AddRoomChargeDTO): Promise<IBookingDocument> {
    // Validate booking exists and is active
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as unknown as IBookingDocument & { roomId: any };

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.checkOutDate) {
      throw new Error('Cannot add charges to completed booking');
    }

    // Validate customerName
    if (!data.customerName || typeof data.customerName !== 'string' || data.customerName.trim().length < 2) {
      throw new Error('Customer name is required and must be at least 2 characters');
    }

    // Validate items
    if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
      throw new Error('Items array is required and must not be empty');
    }

    // Validate total
    const calculatedTotal = data.items.reduce((sum, item) => sum + item.total, 0);
    if (Math.abs(calculatedTotal - data.total) > 0.01) {
      throw new Error(`Total mismatch. Calculated: ${calculatedTotal}, Provided: ${data.total}`);
    }

    // Fetch items from database to validate stock
    const itemNames = data.items.map((item) => item.name);
    const dbItems = await Item.find({ name: { $in: itemNames }, isActive: true }).lean();

    // Create a map for quick lookup
    const itemMap = new Map<string, typeof dbItems[0]>();
    dbItems.forEach((item) => {
      itemMap.set(item.name, item);
    });

    // Validate all items exist and check stock
    const stockErrors: string[] = [];
    const stockUpdates: Array<{ id: string; quantity: number }> = [];

    for (const chargeItem of data.items) {
      const dbItem = itemMap.get(chargeItem.name);
      if (!dbItem) {
        throw new Error(`Item "${chargeItem.name}" not found or inactive`);
      }

      // Validate stock
      if (dbItem.stockLevel < chargeItem.qty) {
        stockErrors.push(
          `Insufficient stock for "${dbItem.name}". Available: ${dbItem.stockLevel}, Requested: ${chargeItem.qty}`
        );
      }

      stockUpdates.push({
        id: dbItem._id.toString(),
        quantity: -chargeItem.qty,
      });
    }

    if (stockErrors.length > 0) {
      throw new Error(stockErrors.join('; '));
    }

    // Deduct stock
    await itemService.bulkUpdateStock(stockUpdates);

    // Create room charge entry
    const roomCharge = {
      customerName: data.customerName.trim(),
      items: data.items,
      total: data.total,
      date: new Date(),
    };

    // Get current booking to calculate new totals
    const currentBooking = await Booking.findById(data.bookingId);
    if (!currentBooking) {
      throw new Error('Booking not found');
    }

    // ADD to posCharges (don't overwrite)
    const newPosCharges = (currentBooking.posCharges || 0) + data.total;
    
    // Recalculate totalAmount: baseRoomCharge + extraCharges + posCharges
    const newTotalAmount = (currentBooking.baseRoomCharge || 0) + (currentBooking.extraCharges || 0) + newPosCharges;
    
    // Recalculate balanceDue
    const newBalanceDue = newTotalAmount - (currentBooking.amountPaid || 0);

    // Update payment status
    let paymentStatus: 'unpaid' | 'partial' | 'paid' = 'unpaid';
    if (currentBooking.amountPaid >= newTotalAmount && currentBooking.amountPaid > 0) {
      paymentStatus = 'paid';
    } else if (currentBooking.amountPaid > 0) {
      paymentStatus = 'partial';
    }

    // Update booking using simple financial model
    const updatedBooking = await Booking.findByIdAndUpdate(
      data.bookingId,
      {
        $push: { roomCharges: roomCharge },
        $set: {
          posCharges: newPosCharges,
          miniMartTotal: newPosCharges, // Keep for backward compatibility
          totalAmount: newTotalAmount,
          balanceDue: Math.max(0, newBalanceDue),
          paymentStatus,
        },
      },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'fullName phone email adhaarNumber')
      .populate('roomId', 'roomNumber type pricePerNight')
      .lean() as unknown as IBookingDocument & { customerId: any; roomId: any };

    if (!updatedBooking) {
      throw new Error('Failed to update booking');
    }

    // Note: We no longer update customer source since Hotel and MiniMart customers are separate
    // Room charges are just added to the booking, but don't affect customer categorization

    return updatedBooking;
  },
};

export default roomChargeService;

