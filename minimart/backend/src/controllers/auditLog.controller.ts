import { Request, Response } from 'express';
import auditLogService from '../services/auditLog.service';
import { AuthRequest } from '../types/auth.types';

export const auditLogController = {
  /**
   * GET /api/audit-logs
   * Get audit logs with filters and pagination (Admin only)
   */
  async getAll(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const userId = req.query.userId as string | undefined;
      const userRole = req.query.userRole as 'admin' | 'staff' | undefined;
      const action = req.query.action as string | undefined;
      const resourceType = req.query.resourceType as string | undefined;
      const resourceId = req.query.resourceId as string | undefined;
      const from = req.query.from ? new Date(req.query.from as string) : undefined;
      const to = req.query.to ? new Date(req.query.to as string) : undefined;

      const result = await auditLogService.getLogs({
        userId,
        userRole,
        action,
        resourceType,
        resourceId,
        from,
        to,
        page,
        limit,
      });

      res.json({
        success: true,
        data: result.logs,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch audit logs';
      console.error('Get audit logs error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/audit-logs/:resourceType/:resourceId
   * Get audit logs for a specific resource (Admin only)
   */
  async getByResource(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { resourceType, resourceId } = req.params;

      if (!resourceType || !resourceId) {
        res.status(400).json({
          success: false,
          error: 'Bad Request',
          message: 'Resource type and resource ID are required',
        });
        return;
      }

      const logs = await auditLogService.getLogsByResource(resourceType, resourceId);

      res.json({
        success: true,
        data: logs,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch audit logs';
      console.error('Get audit logs by resource error:', error);
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default auditLogController;
