import { Request, Response } from 'express';
import invoiceService from '../services/invoice.service';
import { CreateInvoiceDTO } from '../types/minimart.types';

export const invoiceController = {
  /**
   * GET /api/invoices/list
   * Get all invoices
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const invoices = await invoiceService.getAll();
      res.status(200).json({
        success: true,
        data: invoices,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch invoices';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/invoices/:id
   * Get invoice by ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const invoice = await invoiceService.getById(id);
      
      if (!invoice) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Invoice not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: invoice,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch invoice';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default invoiceController;
