import { Request, Response } from 'express';
import invoiceSendService from '../services/invoice-send.service';

export const invoiceController = {
  /**
   * POST /api/hotel/invoices/:bookingId/send
   * Send invoice via WhatsApp or Email
   */
  async sendInvoice(req: Request, res: Response): Promise<void> {
    try {
      const authReq = req as any;
      if (!authReq.admin) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Admin authentication required',
        });
        return;
      }

      const { bookingId } = req.params;
      const { method } = req.body;

      if (!method || !['whatsapp', 'email'].includes(method)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Method must be either "whatsapp" or "email"',
        });
        return;
      }

      const performedBy = authReq.admin.adminId || 'system';

      if (method === 'whatsapp') {
        const { waLink } = await invoiceSendService.sendViaWhatsApp(bookingId, performedBy);
        res.status(200).json({
          success: true,
          data: { waLink },
          message: 'WhatsApp link generated successfully',
        });
      } else if (method === 'email') {
        await invoiceSendService.sendViaEmail(bookingId, performedBy);
        res.status(200).json({
          success: true,
          message: 'Invoice sent via email successfully',
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send invoice';
      const statusCode = message.includes('not found') || message.includes('not configured') ? 400 : 500;
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },
};

export default invoiceController;

