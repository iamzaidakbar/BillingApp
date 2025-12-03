import { Request, Response } from 'express';
import saleService from '../services/sale.service';
import { CreateSaleDTO } from '../types/sale.types';

export const saleController = {
  /**
   * POST /api/sales
   * Create a new sale
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { items, paymentMethod, discount, customerName } = req.body as CreateSaleDTO;

      // Validation
      if (!items || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Items array is required and must not be empty',
        });
        return;
      }

      // Validate each item
      for (const item of items) {
        if (!item.itemId) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Each item must have an itemId',
          });
          return;
        }

        if (!item.qty || typeof item.qty !== 'number' || item.qty < 1) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Each item must have a quantity of at least 1',
          });
          return;
        }
      }

      if (!paymentMethod) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Payment method is required',
        });
        return;
      }

      const validPaymentMethods = ['CASH', 'CARD', 'UPI', 'OTHER'];
      if (!validPaymentMethods.includes(paymentMethod)) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: `Payment method must be one of: ${validPaymentMethods.join(', ')}`,
        });
        return;
      }

      const sale = await saleService.create({
        items,
        paymentMethod,
        discount: discount ?? 0,
        customerName,
      });

      res.status(201).json({
        success: true,
        sale,
        message: 'Sale recorded',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create sale';

      // Check if it's a validation error (item not found)
      if (message.includes('not found')) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message,
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/sales
   * List all sales with pagination
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const { sales, total } = await saleService.getAll({
        page,
        limit,
        startDate,
        endDate,
      });

      res.json({
        success: true,
        data: sales,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch sales';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/sales/:id
   * Get a single sale
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const sale = await saleService.getById(id);

      if (!sale) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Sale not found',
        });
        return;
      }

      res.json({
        success: true,
        data: sale,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch sale';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default saleController;

