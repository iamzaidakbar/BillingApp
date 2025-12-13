import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

/**
 * Email service for sending emails
 * Uses SMTP configuration from environment variables
 */
class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpSecure = process.env.SMTP_SECURE === 'true';

    if (!smtpHost || !smtpUser || !smtpPass) {
      console.warn('[EMAIL] SMTP configuration not found. Email sending will be disabled.');
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    console.log('[EMAIL] Email service initialized');
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    if (!this.transporter) {
      throw new Error('Email service not configured. Please set SMTP environment variables.');
    }

    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      attachments: options.attachments,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('[EMAIL] Email sent successfully:', info.messageId);
    } catch (error) {
      console.error('[EMAIL] Error sending email:', error);
      throw error;
    }
  }

  async sendInvoiceEmail(
    to: string,
    customerName: string,
    invoicePdf: Buffer,
    bookingId: string
  ): Promise<void> {
    const subject = `Invoice from Rumz Residency / Desi Zaika - Booking ${bookingId.slice(-8)}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello ${customerName},</h2>
        <p>Your invoice from <strong>Rumz Residency / Desi Zaika</strong> is ready.</p>
        <p>Please find your invoice attached to this email.</p>
        <p>If you have any questions, please contact us.</p>
        <br>
        <p>Best regards,<br>Rumz Residency / Desi Zaika</p>
      </div>
    `;
    const text = `Hello ${customerName},\n\nYour invoice from Rumz Residency / Desi Zaika is ready.\n\nPlease find your invoice attached to this email.\n\nBest regards,\nRumz Residency / Desi Zaika`;

    await this.sendEmail({
      to,
      subject,
      text,
      html,
      attachments: [
        {
          filename: `invoice_${bookingId.slice(-8)}.pdf`,
          content: invoicePdf,
          contentType: 'application/pdf',
        },
      ],
    });
  }
}

export const emailService = new EmailService();
export default emailService;

