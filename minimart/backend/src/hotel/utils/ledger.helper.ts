import Booking from '../models/Booking';
import { ILedgerEntry } from '../../types/hotel.types';

/**
 * Calculate current balance from ledger
 */
export function calculateBalanceFromLedger(ledger: ILedgerEntry[]): number {
  if (!ledger || ledger.length === 0) return 0;
  const lastEntry = ledger[ledger.length - 1];
  return lastEntry.balanceAfter || 0;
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

  // Update payment status based on balance
  if (newBalance <= 0) {
    booking.paymentStatus = 'paid';
  } else if (currentBalance > 0 && newBalance < currentBalance) {
    // Payment was made (balance decreased)
    booking.paymentStatus = 'partial';
  } else if (entry.type === 'charge' && newBalance > 0) {
    // Charge was added
    booking.paymentStatus = currentBalance <= 0 ? 'unpaid' : 'partial';
  }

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
  addLedgerEntry,
  initializeLedgerWithRoomCharge,
  addMiniMartChargeToLedger,
  addPaymentToLedger,
};

