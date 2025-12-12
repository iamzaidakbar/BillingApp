import { Request, Response } from 'express';
import analyticsService from '../services/analytics.service';

export const analyticsController = {
  /**
   * GET /api/hotel/analytics/v2
   * Get advanced analytics V2
   */
  async getV2(req: Request, res: Response): Promise<void> {
    try {
      const analytics = await analyticsService.getAnalyticsV2();
      res.status(200).json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch analytics';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default analyticsController;

