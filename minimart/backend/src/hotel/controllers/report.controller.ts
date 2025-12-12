import { Request, Response } from 'express';
import reportService from '../services/report.service';

export const reportController = {
  /**
   * GET /api/hotel/reports/summary
   * Get hotel reports summary
   */
  async getSummary(req: Request, res: Response): Promise<void> {
    try {
      const summary = await reportService.getSummary();
      res.json({
        success: true,
        data: summary,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch hotel reports';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default reportController;

