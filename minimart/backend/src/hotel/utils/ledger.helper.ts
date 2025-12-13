import Booking from '../models/Booking';
import { ILedgerEntry, PaymentStatus } from '../../types/hotel.types';

/**
 * Calculate current balance from ledger
 */
export function calculateBalanceFromLedger(ledger: ILedgerEntry[]): number {
  if (!ledger || ledger.length === 0) return 0;
  const lastEntry = ledger[ledger.length - 1];
  return lastEntry.balanceAfter || 0;
}

/**
 * Calculate base charges from ledger (charges only, NO adjustments)
 * CRITICAL: This is the BASE amount before any adjustments
 */
export function calculateBaseChargesFromLedger(ledger: ILedgerEntry[]): number {
  if (!ledger || ledger.length === 0) return 0;
  
  let baseCharges = 0;
  for (const entry of ledger) {
    if (entry.type === 'charge') {
      baseCharges += entry.amount; // Charges are positive
    }
  }
  
  return baseCharges;
}

/**
 * Calculate total adjustments from ledger
 */
export function calculateAdjustmentsFromLedger(ledger: ILedgerEntry[]): number {
  if (!ledger || ledger.length === 0) return 0;
  
  let totalAdjustments = 0;
  for (const entry of ledger) {
    if (entry.type === 'adjustment') {
      totalAdjustments += entry.amount; // Adjustments can be positive or negative
    }
  }
  
  return totalAdjustments;
}

/**
 * Calculate total payments from ledger
 */
export function calculatePaymentsFromLedger(ledger: ILedgerEntry[]): number {
  if (!ledger || ledger.length === 0) return 0;
  
  let totalPayments = 0;
  for (const entry of ledger) {
    if (entry.type === 'payment') {
      totalPayments += Math.abs(entry.amount); // Payments are negative, so we take absolute value
    }
  }
  
  return totalPayments;
}

/**
 * Calculate total charges from ledger (charges + adjustments)
 * CRITICAL: Adjustments are included in totalCharges because they affect the amount owed
 * 
 * totalPayable = baseCharges + adjustments
 * - Positive adjustments increase total
 * - Negative adjustments decrease total
 */
export function calculateTotalChargesFromLedger(ledger: ILedgerEntry[]): number {
  const baseCharges = calculateBaseChargesFromLedger(ledger);
  const adjustments = calculateAdjustmentsFromLedger(ledger);
  return baseCharges + adjustments;
}

/**
 * Calculate financial breakdown from ledger
 * Returns: { baseCharges, adjustments, payments, totalPayable, balanceDue }
 */
export function calculateFinancialBreakdown(ledger: ILedgerEntry[]): {
  baseCharges: number;
  adjustments: number;
  payments: number;
  totalPayable: number;
  balanceDue: number;
} {
  const baseCharges = calculateBaseChargesFromLedger(ledger);
  const adjustments = calculateAdjustmentsFromLedger(ledger);
  const payments = calculatePaymentsFromLedger(ledger);
  const totalPayable = baseCharges + adjustments;
  const balanceDue = totalPayable - payments;
  
  return {
    baseCharges,
    adjustments,
    payments,
    totalPayable,
    balanceDue,
  };
}

/**
 * Calculate payment status from ledger entries
 * CRITICAL: Adjustments reduce balance but do NOT count as payments
 * 
 * Rules:
 * - totalCharges = sum of all 'charge' entries (positive)
 * - totalAdjustments = sum of all 'adjustment' entries (can be negative for discounts)
 * - totalPayments = sum of all 'payment' entries (negative, so we sum absolute values)
 * 
 * balanceDue = totalCharges + totalAdjustments - totalPayments
 * 
 * Payment status:
 * - paid: totalPayments >= (totalCharges + totalAdjustments)
 * - partial: totalPayments > 0 but < (totalCharges + totalAdjustments)
 * - unpaid: totalPayments = 0
 */
export function calculatePaymentStatusFromLedger(ledger: ILedgerEntry[]): PaymentStatus {
  if (!ledger || ledger.length === 0) {
    return 'unpaid';
  }

  let totalCharges = 0;
  let totalAdjustments = 0;
  let totalPayments = 0;

  for (const entry of ledger) {
    if (entry.type === 'charge') {
      totalCharges += entry.amount; // Charges are positive
    } else if (entry.type === 'adjustment') {
      totalAdjustments += entry.amount; // Adjustments can be negative (discounts) or positive
    } else if (entry.type === 'payment') {
      totalPayments += Math.abs(entry.amount); // Payments are negative, so we take absolute value
    }
    // 'refund' entries are handled separately if needed
  }

  const totalOwed = totalCharges + totalAdjustments;
  const balanceDue = totalOwed - totalPayments;

  // CRITICAL: Payment status should ONLY be based on actual payments, NOT adjustments
  // A discount that makes totalOwed negative should NOT mark as "paid" if no payment was made
  // Only mark as "paid" if:
  // 1. totalPayments > 0 (actual payment was made)
  // 2. totalPayments >= totalOwed (payment covers what's owed)
  if (totalPayments > 0 && totalPayments >= totalOwed) {
    return 'paid';
  } else if (totalPayments > 0) {
    return 'partial';
  } else {
    return 'unpaid';
  }
}

/**
 * Add a ledger entry to a booking
 */
export async function addLedgerEntry(
  bookingId: string,
  entry: Omit<ILedgerEntry, '_id' | 'balanceAfter'>
): Promise<ILedgerEntry> {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new Error('Booking not found');
  }

  // Calculate current balance
  const currentBalance = calculateBalanceFromLedger(booking.ledger || []);
  
  // Calculate new balance
  const newBalance = currentBalance + entry.amount;

  // Create ledger entry
  const ledgerEntry: ILedgerEntry = {
    date: entry.date || new Date(),
    type: entry.type,
    description: entry.description,
    amount: entry.amount,
    method: entry.method,
    balanceAfter: newBalance,
  };

  // Add to ledger array
  booking.ledger = booking.ledger || [];
  booking.ledger.push(ledgerEntry as any);

  // CRITICAL: Update payment status ONLY based on actual payments, NOT adjustments
  // Adjustments reduce balance but do NOT count as payments
  if (entry.type === 'adjustment') {
    // Adjustments should NOT change payment status automatically
    // Recalculate payment status from all ledger entries (excluding this adjustment's effect on balance)
    booking.paymentStatus = calculatePaymentStatusFromLedger(booking.ledger);
  } else if (entry.type === 'payment') {
    // Payment was made - recalculate status based on all payments vs charges+adjustments
    booking.paymentStatus = calculatePaymentStatusFromLedger(booking.ledger);
  } else if (entry.type === 'charge') {
    // Charge was added - recalculate status
    booking.paymentStatus = calculatePaymentStatusFromLedger(booking.ledger);
  }
  // For refunds, we can handle separately if needed

  await booking.save();

  return ledgerEntry;
}

/**
 * Initialize ledger with room charge at check-in
 */
export async function initializeLedgerWithRoomCharge(
  bookingId: string,
  roomTotal: number,
  nights: number
): Promise<void> {
  await addLedgerEntry(bookingId, {
    date: new Date(),
    type: 'charge',
    description: `Room Charge (${nights} ${nights === 1 ? 'night' : 'nights'})`,
    amount: roomTotal,
  });
}

/**
 * Add MiniMart charge to ledger
 */
export async function addMiniMartChargeToLedger(
  bookingId: string,
  miniMartTotal: number
): Promise<void> {
  await addLedgerEntry(bookingId, {
    date: new Date(),
    type: 'charge',
    description: 'Desi Zaika Charges',
    amount: miniMartTotal,
  });
}

/**
 * Add payment to ledger
 */
export async function addPaymentToLedger(
  bookingId: string,
  amount: number,
  method: 'cash' | 'upi' | 'card' | 'online',
  notes?: string
): Promise<void> {
  const description = notes ? `Payment Received - ${notes}` : 'Payment Received';
  await addLedgerEntry(bookingId, {
    date: new Date(),
    type: 'payment',
    description,
    amount: -Math.abs(amount), // Negative for payments
    method,
  });
}

export default {
  calculateBalanceFromLedger,
  calculateBaseChargesFromLedger,
  calculateAdjustmentsFromLedger,
  calculatePaymentsFromLedger,
  calculateTotalChargesFromLedger,
  calculateFinancialBreakdown,
  calculatePaymentStatusFromLedger,
  addLedgerEntry,
  initializeLedgerWithRoomCharge,
  addMiniMartChargeToLedger,
  addPaymentToLedger,
};

