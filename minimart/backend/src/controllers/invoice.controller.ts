import { Request, Response } from 'express';
import invoiceService from '../services/invoice.service';
import { CreateInvoiceDTO } from '../types/minimart.types';

export const invoiceController = {
  /**
   * GET /api/invoices/list?page=1&limit=25&search=...&type=...&from=...&to=...
   * Get all invoices with pagination and filtering
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 25, 1), 200);
      const { search, type, from, to } = req.query;

      const result = await invoiceService.getAllPaginated({
        search: (search as string) || undefined,
        type: (type as 'hotel' | 'minimart') || undefined,
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
        page,
        limit,
      });

      res.status(200).json({
        success: true,
        ...result,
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
