import { Request, Response } from 'express';
import purchaseService from '../services/purchase.service';

export const purchaseController = {
  /**
   * GET /api/minimart/purchases
   * Get all purchases
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const purchases = await purchaseService.getAll();

      res.json({
        success: true,
        data: purchases,
        count: purchases.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch purchases';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/minimart/purchases/:id
   * Get purchase by ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const purchase = await purchaseService.getById(id);

      if (!purchase) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Purchase not found',
        });
        return;
      }

      res.json({
        success: true,
        data: purchase,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch purchase';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/minimart/purchases/customer/:customerId
   * Get purchases by customer ID
   */
  async getByCustomerId(req: Request, res: Response): Promise<void> {
    try {
      const { customerId } = req.params;
      const purchases = await purchaseService.getByCustomerId(customerId);

      res.json({
        success: true,
        data: purchases,
        count: purchases.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch customer purchases';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default purchaseController;
