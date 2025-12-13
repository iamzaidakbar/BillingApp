import Booking from '../models/Booking';
import { IBookingDocument } from '../../types/hotel.types';
import invoiceService from './invoice.service';
import emailService from '../../utils/email.service';

/**
 * Service for sending invoices via WhatsApp or Email
 */
export const invoiceSendService = {
  /**
   * Generate secure invoice URL (for WhatsApp sharing)
   * In production, this would be a short-lived signed URL
   */
  async generateInvoiceUrl(bookingId: string): Promise<string> {
    // For now, return a simple URL pattern
    // In production, implement signed URLs with expiration
    const baseUrl = process.env.FRONTEND_URL || 'https://desizaika.up.railway.app';
    return `${baseUrl}/admin/hotel/invoice/${bookingId}`;
  },

  /**
   * Send invoice via WhatsApp
   * Returns wa.me link for frontend to open
   */
  async sendViaWhatsApp(bookingId: string, performedBy: string): Promise<{ waLink: string }> {
    const booking = await Booking.findById(bookingId)
      .populate('customerId', 'fullName phone')
      .lean() as unknown as IBookingDocument & { customerId: any };

    if (!booking) {
      throw new Error('Booking not found');
    }

    const customer = booking.customerId;
    if (!customer || !customer.phone) {
      throw new Error('Customer phone number not found');
    }

    // Generate invoice URL
    const invoiceUrl = await this.generateInvoiceUrl(bookingId);

    // Construct WhatsApp message
    const message = `Hello ${customer.fullName}, your invoice from Rumz Residency / Desi Zaika is ready.\n\nDownload here: ${invoiceUrl}`;

    // Encode message for URL
    const encodedMessage = encodeURIComponent(message);

    // Generate wa.me link
    const phone = customer.phone.replace(/[^0-9]/g, ''); // Remove non-numeric chars
    const countryCode = phone.startsWith('91') ? '' : '91'; // Add country code if not present
    const waLink = `https://wa.me/${countryCode}${phone}?text=${encodedMessage}`;

    // Update booking invoice communication status
    const currentStatus = booking.invoiceCommunication?.status || 'pending';
    const newStatus = currentStatus === 'sent' || currentStatus === 'resent' ? 'resent' : 'sent';

    await Booking.findByIdAndUpdate(bookingId, {
      $set: {
        'invoiceCommunication.status': newStatus,
        'invoiceCommunication.sentVia': 'whatsapp',
        'invoiceCommunication.sentAt': new Date(),
      },
    });

    // Log to audit log
    const AuditLog = (await import('../../models/AuditLog')).default;
    await AuditLog.create({
      actionType: 'INVOICE_SENT',
      entityType: 'Booking',
      entityId: bookingId,
      performedBy,
      details: {
        method: 'whatsapp',
        phone: customer.phone,
      },
    });

    return { waLink };
  },

  /**
   * Send invoice via Email
   */
  async sendViaEmail(bookingId: string, performedBy: string): Promise<void> {
    const booking = await Booking.findById(bookingId)
      .populate('customerId', 'fullName email')
      .lean() as unknown as IBookingDocument & { customerId: any };

    if (!booking) {
      throw new Error('Booking not found');
    }

    const customer = booking.customerId;
    if (!customer || !customer.email) {
      throw new Error('Customer email not found');
    }

    try {
      // Generate invoice data
      const invoiceData = await invoiceService.getInvoiceData(bookingId);

      // Generate PDF (we'll need to call the frontend function or replicate it)
      // For now, we'll create a simple PDF using a library
      // Note: This requires pdfkit or similar library
      // For MVP, we can return the invoice data and let frontend generate PDF
      // Or use a headless browser to generate PDF from HTML

      // For now, throw an error indicating PDF generation needs to be implemented
      // In production, use pdfkit or puppeteer to generate PDF server-side
      throw new Error('Email PDF generation not yet implemented. Please use WhatsApp for now.');

      // Once PDF is generated:
      // await emailService.sendInvoiceEmail(
      //   customer.email,
      //   customer.fullName,
      //   pdfBuffer,
      //   bookingId
      // );

      // Update booking invoice communication status
      // const currentStatus = booking.invoiceCommunication?.status || 'pending';
      // const newStatus = currentStatus === 'sent' || currentStatus === 'resent' ? 'resent' : 'sent';
      // await Booking.findByIdAndUpdate(bookingId, {
      //   $set: {
      //     'invoiceCommunication.status': newStatus,
      //     'invoiceCommunication.sentVia': 'email',
      //     'invoiceCommunication.sentAt': new Date(),
      //   },
      // });
    } catch (error) {
      // Mark as failed
      await Booking.findByIdAndUpdate(bookingId, {
        $set: {
          'invoiceCommunication.status': 'failed',
        },
      });

      throw error;
    }
  },
};

export default invoiceSendService;

