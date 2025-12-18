import { Request, Response } from 'express';
import saleService from '../services/sale.service';
import auditLogService from '../services/auditLog.service';
import { CreateSaleDTO, PaymentDTO } from '../types/sale.types';
import { AuthRequest } from '../types/auth.types';
import { getClientIp, getUserAgent } from '../utils/audit';

const VALID_PAYMENT_METHODS = ['CASH', 'UPI', 'CARD', 'WALLET', 'OTHER'];

export const saleController = {
  /**
   * POST /api/sales
   * Create a new sale with split payment support
   */
  async create(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { items, paymentMethod, payments, discount, customerName } = req.body as CreateSaleDTO;

      // Validate customerName (required)
      if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Customer name is required and must be at least 2 characters',
        });
        return;
      }

      // Validate items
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

      // Validate payments (if provided)
      if (payments && Array.isArray(payments) && payments.length > 0) {
        for (let i = 0; i < payments.length; i++) {
          const payment = payments[i] as PaymentDTO;
          
          if (!payment.method) {
            res.status(400).json({
              success: false,
              error: 'Validation Error',
              message: `Payment ${i + 1} must have a method`,
            });
            return;
          }

          if (!VALID_PAYMENT_METHODS.includes(payment.method)) {
            res.status(400).json({
              success: false,
              error: 'Validation Error',
              message: `Payment method must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`,
            });
            return;
          }

          if (typeof payment.amount !== 'number' || payment.amount <= 0) {
            res.status(400).json({
              success: false,
              error: 'Validation Error',
              message: `Payment ${i + 1} must have a positive amount`,
            });
            return;
          }
        }
      } else if (!paymentMethod) {
        // Backward compatibility: require paymentMethod if no payments array
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Payment method is required (either payments array or paymentMethod)',
        });
        return;
      } else if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        // Validate legacy paymentMethod
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: `Payment method must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`,
        });
        return;
      }

      // Create sale
      const result = await saleService.create(
        {
          items,
          paymentMethod,
          payments,
          discount: discount ?? 0,
          customerName,
        },
        req.admin?.adminId
      );

      // Log audit action
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'create',
            resourceType: 'Sale',
            resourceId: result.sale._id.toString(),
            changes: { after: { invoiceNumber: result.sale.invoiceNumber, total: result.sale.total } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          // Don't fail the request if audit logging fails
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.status(201).json({
        success: true,
        sale: result.sale,
        changeGiven: result.changeGiven,
        message: 'Sale recorded',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create sale';

      // Check if it's a validation/business error
      if (
        message.includes('not found') ||
        message.includes('Insufficient') ||
        message.includes('Invalid payment') ||
        message.includes('required')
      ) {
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
