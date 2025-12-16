import { Request, Response } from 'express';
import notificationService from '../services/notification.service';

export const notificationController = {
  /**
   * GET /api/notifications
   * Get all notifications
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const notifications = await notificationService.getAll(limit);
      const unreadCount = await notificationService.getUnreadCount();

      res.json({
        success: true,
        data: notifications,
        unreadCount,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch notifications';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/notifications/filtered
   * Get filtered notifications with pagination
   */
  async getFiltered(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const type = req.query.type as string | undefined;
      const severity = req.query.severity as string | undefined;
      const isRead = req.query.isRead === 'true' ? true : req.query.isRead === 'false' ? false : undefined;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const result = await notificationService.getFiltered({
        type,
        severity,
        isRead,
        startDate,
        endDate,
        page,
        limit,
      });

      res.json({
        success: true,
        data: result.notifications,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch notifications';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PATCH /api/notifications/:id/read
   * Mark notification as read
   */
  async markAsRead(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const notification = await notificationService.markAsRead(id);

      if (!notification) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Notification not found',
        });
        return;
      }

      res.json({
        success: true,
        data: notification,
        message: 'Notification marked as read',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to mark notification as read';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PATCH /api/notifications/read-all
   * Mark all notifications as read
   */
  async markAllAsRead(req: Request, res: Response): Promise<void> {
    try {
      const result = await notificationService.markAllAsRead();

      res.json({
        success: true,
        message: 'All notifications marked as read',
        modifiedCount: result.modifiedCount,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to mark all notifications as read';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * DELETE /api/notifications/:id
   * Delete a notification
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deleted = await notificationService.delete(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Notification not found',
        });
        return;
      }

      res.json({
        success: true,
        message: 'Notification deleted',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete notification';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/notifications/check-overdue
   * Manually trigger overdue checkout check
   */
  async checkOverdue(req: Request, res: Response): Promise<void> {
    try {
      const checkOverdueCheckouts = (await import('../services/overdueCheckout.service')).default;
      await checkOverdueCheckouts();

      res.json({
        success: true,
        message: 'Overdue checkout check completed',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to check overdue checkouts';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default notificationController;

