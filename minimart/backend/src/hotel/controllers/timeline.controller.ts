import { Request, Response } from 'express';
import timelineService from '../services/timeline.service';

export const timelineController = {
  /**
   * GET /api/hotel/timeline
   * Get timeline data for all rooms with their bookings
   */
  async getTimeline(req: Request, res: Response): Promise<void> {
    try {
      const timeline = await timelineService.getTimeline();

      res.json({
        success: true,
        data: timeline,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch timeline';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default timelineController;

