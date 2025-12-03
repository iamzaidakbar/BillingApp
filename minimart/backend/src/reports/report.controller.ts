import { Request, Response } from 'express';
import reportService from './report.service';

export const reportController = {
  /**
   * GET /api/reports/daily
   * Get daily sales report
   */
  async getDailyReport(req: Request, res: Response): Promise<void> {
    try {
      const { date } = req.query;

      // Parse date or use today
      let reportDate: Date;
      if (date && typeof date === 'string') {
        reportDate = new Date(date);
        if (isNaN(reportDate.getTime())) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Invalid date format. Use YYYY-MM-DD',
          });
          return;
        }
      } else {
        reportDate = new Date();
      }

      const report = await reportService.getDailyReport(reportDate);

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

      // Default date range: last 7 days
      let fromDate: Date;
      let toDate: Date;

      if (from && typeof from === 'string') {
        fromDate = new Date(from);
        if (isNaN(fromDate.getTime())) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Invalid "from" date format. Use YYYY-MM-DD',
          });
          return;
        }
      } else {
        fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - 7);
      }

      if (to && typeof to === 'string') {
        toDate = new Date(to);
        if (isNaN(toDate.getTime())) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Invalid "to" date format. Use YYYY-MM-DD',
          });
          return;
        }
      } else {
        toDate = new Date();
      }

      // Validate date range
      if (fromDate > toDate) {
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
        fromDate,
        toDate,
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

