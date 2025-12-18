import { InvoiceData } from '../types/hotel';
import { generateWhatsAppUrl } from './whatsapp';

/**
 * Format price in Indian Rupee format
 */
function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * Format date
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Generate WhatsApp message for hotel invoice
 */
export function generateHotelInvoiceWhatsAppMessage(invoiceData: InvoiceData): string {
  let message = `🏨 *Rumz Residency - Final Invoice*\n\n`;
  
  message += `*Guest Information:*\n`;
  message += `Name: ${invoiceData.customer.fullName}\n`;
  message += `Phone: ${invoiceData.customer.phone}\n`;
  message += `Aadhaar: ${invoiceData.customer.adhaarNumber}\n\n`;
  
  message += `*Booking Details:*\n`;
  // For now we keep a primary room representation for backward compatibility
  message += `Room: ${invoiceData.room.roomNumber} (${invoiceData.room.type})\n`;
  message += `Check-in: ${formatDate(invoiceData.booking.checkInDate)}\n`;
  if (invoiceData.booking.checkOutDate) {
    message += `Check-out: ${formatDate(invoiceData.booking.checkOutDate)}\n`;
  }
  message += `Nights: ${invoiceData.booking.numberOfNights}\n`;
  message += `Guests: ${invoiceData.booking.numberOfGuests}\n\n`;
  
  message += `*Room Charges (Rumz Residency):*\n`;
  invoiceData.roomCharges.forEach((charge) => {
    message += `${formatDate(charge.date)}: ${charge.nights} nights × ${formatPrice(charge.pricePerNight)} = ${formatPrice(charge.total)}\n`;
  });
  
  // Show discount if applicable
  if (invoiceData.totals.discount && invoiceData.totals.discount > 0) {
    message += `Original Room Charges: ${formatPrice(invoiceData.totals.roomTotal + invoiceData.totals.discount)}\n`;
    message += `Discount: -${formatPrice(invoiceData.totals.discount)}\n`;
  }
  
  message += `Room Total: ${formatPrice(invoiceData.totals.roomTotal)}\n\n`;
  
  if (invoiceData.miniMartCharges.length > 0) {
    message += `*Desi Zaika Charges:*\n`;
    invoiceData.miniMartCharges.forEach((charge) => {
      message += `\n${formatDate(charge.date)} - ${charge.customerName}:\n`;
      charge.items.forEach((item) => {
        message += `  ${item.name} × ${item.qty} = ${formatPrice(item.total)}\n`;
      });
      message += `  Subtotal: ${formatPrice(charge.total)}\n`;
    });
    message += `Desi Zaika Total: ${formatPrice(invoiceData.totals.miniMartTotal)}\n\n`;
  }
  
  message += `*Grand Total: ${formatPrice(invoiceData.totals.grandTotal)}*\n\n`;
  message += `Thank you for staying with us!\n`;
  message += `MiniMart Services by Desi Zaika`;
  
  return message;
}

/**
 * Generate WhatsApp URL for hotel invoice
 */
export function generateHotelInvoiceWhatsAppUrl(phone: string, invoiceData: InvoiceData, countryCode: string = '91'): string {
  const message = generateHotelInvoiceWhatsAppMessage(invoiceData);
  return generateWhatsAppUrl(phone, message, countryCode);
}

