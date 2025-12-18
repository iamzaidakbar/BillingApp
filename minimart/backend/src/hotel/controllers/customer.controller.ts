import { Request, Response } from 'express';
import customerService from '../services/customer.service';
import auditLogService from '../../services/auditLog.service';
import { CreateCustomerDTO, UpdateCustomerDTO } from '../../types/hotel.types';
import { validateObjectId } from '../../middleware/validateObjectId';
import { AuthRequest } from '../../types/auth.types';
import { getClientIp, getUserAgent } from '../../utils/audit';

export const customerController = {
  /**
   * POST /api/hotel/customers/create
   * Create a new customer
   */
  async create(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreateCustomerDTO;

      // Validation
      if (!data.fullName || typeof data.fullName !== 'string' || data.fullName.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Full name is required',
        });
        return;
      }

      if (!data.phone || typeof data.phone !== 'string') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Phone number is required',
        });
        return;
      }

      // Aadhaar is now optional - only validate if provided
      if (data.adhaarNumber && typeof data.adhaarNumber !== 'string') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Aadhaar number must be a string if provided',
        });
        return;
      }

      const customer = await customerService.create(data, req.admin?.adminId);

      // Log audit action
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'create',
            resourceType: 'Customer',
            resourceId: customer._id.toString(),
            changes: { after: { fullName: customer.fullName, phone: customer.phone } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.status(201).json({
        success: true,
        data: customer,
        message: 'Customer created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create customer';
      const statusCode = message.includes('already exists') || message.includes('must be') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/customers/list?page=1&limit=25&search=...
   * Get all customers with pagination and filtering
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 25, 1), 200);
      const { search } = req.query;

      const result = await customerService.getAllPaginated({
        search: (search as string) || undefined,
        page,
        limit,
      });

      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch customers';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/hotel/customers/:id
   * Get customer by ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const customer = await customerService.getById(id);

      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Customer not found',
        });
        return;
      }

      res.json({
        success: true,
        data: customer,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch customer';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/hotel/customers/:id
   * Update customer
   */
  async update(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateCustomerDTO;

      const customer = await customerService.update(id, data, req.admin?.adminId);

      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Customer not found',
        });
        return;
      }

      // Log audit action
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'update',
            resourceType: 'Customer',
            resourceId: customer._id.toString(),
            changes: { after: data },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.json({
        success: true,
        data: customer,
        message: 'Customer updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update customer';
      const statusCode = message.includes('must be') ? 400 : 500;
      
      res.status(statusCode).json({
        success: false,
        error: statusCode === 400 ? 'Validation Error' : 'Server Error',
        message,
      });
    }
  },

  /**
   * DELETE /api/hotel/customers/:id
   * Delete customer
   */
  async delete(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const customer = await customerService.delete(id);

      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Customer not found',
        });
        return;
      }

      // Log audit action
      if (req.admin?.adminId && req.admin?.role) {
        try {
          await auditLogService.logAction({
            userId: req.admin.adminId,
            userRole: req.admin.role,
            action: 'delete',
            resourceType: 'Customer',
            resourceId: customer._id.toString(),
            changes: { before: { fullName: customer.fullName } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.json({
        success: true,
        data: customer,
        message: 'Customer deleted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete customer';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default customerController;

