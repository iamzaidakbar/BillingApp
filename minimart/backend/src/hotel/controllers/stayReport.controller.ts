import { Request, Response } from 'express';
import stayReportService from '../services/stayReport.service';

export const stayReportController = {
  /**
   * GET /api/hotel/reports/stays
   * Get all stay reports with pagination and filters
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const customerName = req.query.customerName as string | undefined;
      const roomNumber = req.query.roomNumber as string | undefined;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const result = await stayReportService.getAll({
        customerName,
        roomNumber,
        startDate,
        endDate,
        page,
        limit,
      });

      res.json({
        success: true,
        data: result.reports,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch stay reports';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default stayReportController;

