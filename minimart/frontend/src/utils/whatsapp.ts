import { SaleResponse } from '../types/pos';
import { getPDFAsDataURL } from './pdfReceipt';

/**
 * Format price in Indian Rupee format
 */
function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * Format date and time in readable format
 */
function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Build WhatsApp invoice message from sale data
 * Includes PDF receipt link
 */
export async function buildWhatsAppInvoiceMessage(
  sale: SaleResponse,
  customerName?: string
): Promise<string> {
  const lines: string[] = [];

  // Header
  lines.push('🛒 *MiniMart Invoice*');
  lines.push('');
  
  // Invoice Number
  lines.push(`Invoice No: *${sale.invoiceNumber}*`);
  
  // Date
  lines.push(`Date: ${formatDateTime(sale.createdAt)}`);
  
  // Customer Name (if provided)
  if (customerName && customerName.trim()) {
    lines.push(`Customer: *${customerName.trim()}*`);
  } else if (sale.customerName) {
    lines.push(`Customer: *${sale.customerName}*`);
  }
  
  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('');
  
  // Items
  lines.push('*Items:*');
  sale.items.forEach((item) => {
    lines.push(`${item.name} x${item.qty} = ${formatPrice(item.lineTotal)}`);
  });
  
  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('');
  
  // Totals
  lines.push(`Subtotal: ${formatPrice(sale.subtotal)}`);
  
  if (sale.taxTotal > 0) {
    lines.push(`Tax: ${formatPrice(sale.taxTotal)}`);
  } else {
    lines.push('Tax: ₹0');
  }
  
  if (sale.discount > 0) {
    lines.push(`Discount: -${formatPrice(sale.discount)}`);
  }
  
  lines.push('');
  lines.push(`*Total: ${formatPrice(sale.total)}*`);
  lines.push('');
  
  // Payment Details
  lines.push('*Payment Details:*');
  if (sale.payments && sale.payments.length > 1) {
    // Multiple payments
    sale.payments.forEach((payment) => {
      let paymentLine = `${payment.method}`;
      if (payment.reference) {
        paymentLine += ` (${payment.reference})`;
      }
      paymentLine += `: ${formatPrice(payment.amount)}`;
      lines.push(paymentLine);
    });
  } else {
    // Single payment
    lines.push(`Paid by: ${sale.paymentMethod}`);
  }
  
  if (sale.change && sale.change > 0) {
    lines.push(`Change: ${formatPrice(sale.change)}`);
  }
  
  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('');
  lines.push('📄 *PDF Receipt attached*');
  lines.push('');
  lines.push('Thank you for shopping! 🙏');
  lines.push('Visit again soon!');
  
  return lines.join('\n');
}

/**
 * Validate phone number
 * Returns true if valid, false otherwise
 */
export function validatePhoneNumber(phone: string): boolean {
  // Remove all non-digit characters
  const digitsOnly = phone.replace(/\D/g, '');
  
  // Check if it's between 10 and 15 digits (international format)
  return digitsOnly.length >= 10 && digitsOnly.length <= 15;
}

/**
 * Format phone number for WhatsApp (adds country code if needed)
 */
export function formatPhoneForWhatsApp(phone: string, countryCode: string = '91'): string {
  // Remove all non-digit characters
  const digitsOnly = phone.replace(/\D/g, '');
  
  // If already starts with country code, return as is
  if (digitsOnly.startsWith(countryCode)) {
    return digitsOnly;
  }
  
  // Otherwise, prepend country code
  return countryCode + digitsOnly;
}

/**
 * Generate WhatsApp URL with pre-filled message
 */
export function generateWhatsAppUrl(phone: string, message: string, countryCode: string = '91'): string {
  const formattedPhone = formatPhoneForWhatsApp(phone, countryCode);
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
}

/**
 * Upload PDF to a temporary file hosting service and get shareable link
 * Using file.io API (free, no signup required)
 */
async function uploadPDFToFileHosting(pdfDataUrl: string): Promise<string> {
  try {
    // Convert data URL to blob
    const response = await fetch(pdfDataUrl);
    const blob = await response.blob();
    
    // Create form data
    const formData = new FormData();
    formData.append('file', blob, `receipt-${Date.now()}.pdf`);
    
    // Upload to file.io (free temporary file hosting)
    const uploadResponse = await fetch('https://file.io', {
      method: 'POST',
      body: formData,
    });
    
    if (!uploadResponse.ok) {
      throw new Error('Failed to upload PDF');
    }
    
    const result = await uploadResponse.json();
    
    if (result.success && result.link) {
      return result.link;
    }
    
    throw new Error('No link received from file hosting service');
  } catch (error) {
    console.error('Error uploading PDF:', error);
    throw error;
  }
}

/**
 * Generate WhatsApp message with PDF receipt
 * Returns the message text and PDF data URL
 */
export async function generateWhatsAppMessageWithPDF(
  sale: SaleResponse,
  customerName?: string
): Promise<{ message: string; pdfDataUrl: string; pdfLink?: string }> {
  // Generate PDF
  const pdfDataUrl = await getPDFAsDataURL(sale);
  
  // Try to upload PDF and get shareable link
  let pdfLink: string | undefined;
  try {
    pdfLink = await uploadPDFToFileHosting(pdfDataUrl);
  } catch (error) {
    console.warn('Could not upload PDF to hosting service, will use data URL fallback');
  }
  
  // Build message
  let message = await buildWhatsAppInvoiceMessage(sale, customerName);
  
  // Add PDF link if available
  if (pdfLink) {
    message += `\n\n📎 Download PDF Receipt:\n${pdfLink}`;
  }
  
  return {
    message,
    pdfDataUrl,
    pdfLink,
  };
}
