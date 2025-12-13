import { Types } from 'mongoose';
import Booking from '../models/Booking';
import AuditLog from '../../models/AuditLog';
import ledgerHelper from '../utils/ledger.helper';

export interface CheckoutManualAdjustmentDTO {
  bookingId: string;
  adjustmentType: 'discount' | 'adjustment';
  value: number;
  mode: 'flat' | 'percentage';
  direction?: 'increase' | 'decrease'; // For adjustment type: increase = positive, decrease = negative
  reason: string;
}

interface AdjustmentContext {
  performedBy: string;
  ipAddress?: string;
}

export const checkoutAdjustmentService = {
  /**
   * Apply manual adjustment during checkout (discount or adjustment)
   * ONLY allowed for ACTIVE bookings (during checkout flow)
   */
  async applyManualAdjustment(
    data: CheckoutManualAdjustmentDTO,
    context: AdjustmentContext
  ): Promise<any> {
    const booking = await Booking.findById(data.bookingId)
      .populate('roomId')
      .lean() as any;

    if (!booking) {
      throw new Error('Booking not found');
    }

    // CRITICAL: Only allow for ACTIVE bookings (not checked out)
    if (booking.checkOutDate) {
      throw new Error('Manual adjustments can only be applied during checkout (booking must be active)');
    }

    // CRITICAL: Calculate financial breakdown from ledger
    // NEVER use totalAmount as input - always calculate from ledger
    const financialBreakdown = ledgerHelper.calculateFinancialBreakdown(booking.ledger || []);
    let { baseCharges, adjustments: currentAdjustments, totalPayable: currentTotalPayable } = financialBreakdown;

    // CRITICAL: If ledger is empty or has no charges, calculate baseCharges from booking data
    // This handles cases where nightly charges haven't been added to ledger yet
    if (baseCharges === 0 && (!booking.ledger || booking.ledger.length === 0 || !booking.ledger.some((e: any) => e.type === 'charge'))) {
      // Calculate base charges from booking data
      const room = booking.roomId as any;
      if (room && booking.checkInDate) {
        const checkInDate = new Date(booking.checkInDate);
        const now = new Date();
        const diffTime = now.getTime() - checkInDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const nights = Math.max(1, diffDays);
        const roomStayTotal = nights * (room.pricePerNight || 0);
        const miniMartTotal = booking.miniMartTotal || 0;
        baseCharges = roomStayTotal + miniMartTotal;
        // Recalculate totalPayable with the new baseCharges
        currentTotalPayable = baseCharges + currentAdjustments;
      }
    }

    // Calculate adjustment amount
    let adjustmentAmount = 0;
    if (data.mode === 'flat') {
      adjustmentAmount = data.value;
    } else if (data.mode === 'percentage') {
      // CRITICAL: For percentage, use BASE CHARGES only, not totalPayable
      // This prevents adjustments from being applied to previous adjustments
      adjustmentAmount = (baseCharges * data.value) / 100;
    }

    // CRITICAL: Sign matters!
    // - For "discount": make it negative (reduces payable)
    // - For "adjustment": use direction to determine sign (increase = positive, decrease = negative)
    if (data.adjustmentType === 'discount') {
      adjustmentAmount = -Math.abs(adjustmentAmount); // Always negative for discounts
    } else if (data.adjustmentType === 'adjustment') {
      // For "adjustment" type, use direction to determine sign
      if (data.direction === 'increase') {
        adjustmentAmount = Math.abs(adjustmentAmount); // Positive increases payable
      } else {
        adjustmentAmount = -Math.abs(adjustmentAmount); // Negative decreases payable
      }
    }

    // CRITICAL: Cap negative adjustments so totalPayable never goes below 0
    // Only cap if adjustment would make totalPayable negative
    const newTotalPayable = currentTotalPayable + adjustmentAmount;
    if (newTotalPayable < 0 && adjustmentAmount < 0) {
      // Cap the negative adjustment to prevent negative totalPayable
      adjustmentAmount = -currentTotalPayable; // This will make newTotalPayable = 0
    }

    // Create BEFORE snapshot with financial breakdown
    const beforeSnapshot = {
      baseCharges,
      adjustments: currentAdjustments,
      payments: financialBreakdown.payments,
      totalPayable: currentTotalPayable,
      ledgerEntries: booking.ledger?.length || 0,
    };

    // Add ledger entry for the adjustment
    const description = data.adjustmentType === 'discount'
      ? `Manual Discount (${data.mode === 'flat' ? `₹${Math.abs(adjustmentAmount)}` : `${data.value}%`})`
      : `Manual Adjustment (${data.mode === 'flat' ? `${adjustmentAmount >= 0 ? '+' : ''}₹${Math.abs(adjustmentAmount)}` : `${adjustmentAmount >= 0 ? '+' : ''}${data.value}%`})`;

    await ledgerHelper.addLedgerEntry(data.bookingId, {
      date: new Date(),
      type: 'adjustment', // CRITICAL: Use 'adjustment' type, NOT 'charge' or 'payment'
      description,
      amount: adjustmentAmount, // Can be positive (increases) or negative (decreases)
      method: undefined,
      isManuallyOverridden: true,
      overrideReason: data.reason,
    });

    // CRITICAL: Recalculate financial breakdown from ledger after adding adjustment
    // This ensures totalAmount always matches the ledger
    const updatedBooking = await Booking.findById(data.bookingId);
    if (!updatedBooking) {
      throw new Error('Booking not found after adding adjustment');
    }
    
    const updatedFinancialBreakdown = ledgerHelper.calculateFinancialBreakdown(updatedBooking.ledger || []);
    
    // CRITICAL: Recalculate payment status - adjustments should NOT change payment status
    // Payment status should only change when actual payments are made
    const paymentStatus = ledgerHelper.calculatePaymentStatusFromLedger(updatedBooking.ledger || []);
    
    // Update booking total from ledger calculation
    await Booking.findByIdAndUpdate(data.bookingId, {
      $set: { 
        totalAmount: updatedFinancialBreakdown.totalPayable,
        paymentStatus: paymentStatus, // Explicitly set payment status to prevent incorrect updates
        hasManualOverride: true,
      },
    });

    // Create AFTER snapshot with financial breakdown
    const afterSnapshot = {
      baseCharges: updatedFinancialBreakdown.baseCharges,
      adjustments: updatedFinancialBreakdown.adjustments,
      payments: updatedFinancialBreakdown.payments,
      totalPayable: updatedFinancialBreakdown.totalPayable,
      adjustmentAmount,
      adjustmentType: data.adjustmentType,
      mode: data.mode,
      value: data.value,
    };

    // Create audit log
    await AuditLog.create({
      actionType: 'CHECKOUT_MANUAL_ADJUSTMENT',
      entityType: 'invoice',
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
};

export default checkoutAdjustmentService;

