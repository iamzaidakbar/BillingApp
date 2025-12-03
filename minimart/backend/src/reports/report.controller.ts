import { Request, Response } from 'express';
import reportService from './report.service';
import { formatDateIST } from '../utils/date';

export const reportController = {
  /**
   * GET /api/reports/daily
   * Get daily sales report
   */
  async getDailyReport(req: Request, res: Response): Promise<void> {
    try {
      const { date } = req.query;

      // Parse date or use today (in IST)
      let dateStr: string;
      if (date && typeof date === 'string') {
        // Validate date format (YYYY-MM-DD)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Invalid date format. Use YYYY-MM-DD',
          });
          return;
        }
        dateStr = date;
      } else {
        // Use today's date in IST
        dateStr = formatDateIST(new Date());
      }

      const report = await reportService.getDailyReport(dateStr);

      res.json({
        success: true,
        ...report,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate daily report';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/reports/item-sales
   * Get item-wise sales report
   */
  async getItemSalesReport(req: Request, res: Response): Promise<void> {
    try {
      const { from, to, itemId } = req.query;

      // Default date range: last 7 days (in IST)
      let fromStr: string;
      let toStr: string;

      if (from && typeof from === 'string') {
        // Validate date format (YYYY-MM-DD)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Invalid "from" date format. Use YYYY-MM-DD',
          });
          return;
        }
        fromStr = from;
      } else {
        // Default to 7 days ago in IST
        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - 7);
        fromStr = formatDateIST(fromDate);
      }

      if (to && typeof to === 'string') {
        // Validate date format (YYYY-MM-DD)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Invalid "to" date format. Use YYYY-MM-DD',
          });
          return;
        }
        toStr = to;
      } else {
        // Default to today in IST
        toStr = formatDateIST(new Date());
      }

      // Validate date range
      if (fromStr > toStr) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: '"from" date cannot be after "to" date',
        });
        return;
      }

      // Validate itemId if provided
      let validatedItemId: string | undefined;
      if (itemId !== undefined) {
        if (typeof itemId !== 'string') {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'itemId must be a single string value',
          });
          return;
        }
        // Validate MongoDB ObjectId format (24 hex characters)
        if (!/^[0-9a-fA-F]{24}$/.test(itemId)) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'itemId must be a valid ObjectId',
          });
          return;
        }
        validatedItemId = itemId;
      }

      const report = await reportService.getItemSalesReport(
        fromStr,
        toStr,
        validatedItemId
      );

      res.json({
        success: true,
        ...report,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate item sales report';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default reportController;
