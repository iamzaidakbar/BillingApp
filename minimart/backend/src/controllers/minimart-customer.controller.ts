import { Request, Response } from 'express';
import minimartCustomerService from '../services/minimart-customer.service';
import { CreateMiniMartCustomerDTO, UpdateMiniMartCustomerDTO } from '../types/minimart.types';
import { validateObjectId } from '../middleware/validateObjectId';

export const minimartCustomerController = {
  /**
   * POST /api/minimart/customers/create
   * Create a new MiniMart customer
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as CreateMiniMartCustomerDTO;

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

      const customer = await minimartCustomerService.create(data);

      res.status(201).json({
        success: true,
        data: customer,
        message: 'MiniMart customer created successfully',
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
   * GET /api/minimart/customers/list?page=1&limit=25&search=...
   * Get all MiniMart customers with pagination and filtering
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(parseInt(req.query.page as string) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 25, 1), 200);
      const { search } = req.query;

      const result = await minimartCustomerService.getAllPaginated({
        search: (search as string) || undefined,
        page,
        limit,
      });

      res.status(200).json({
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
   * GET /api/minimart/customers/:id
   * Get MiniMart customer by ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const customer = await minimartCustomerService.getById(id);
      
      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Customer not found',
        });
        return;
      }

      res.status(200).json({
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
   * PUT /api/minimart/customers/:id
   * Update MiniMart customer
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateMiniMartCustomerDTO;

      const customer = await minimartCustomerService.update(id, data);
      
      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Customer not found',
        });
        return;
      }

      res.status(200).json({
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
   * DELETE /api/minimart/customers/:id
   * Delete MiniMart customer
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const customer = await minimartCustomerService.delete(id);
      
      if (!customer) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Customer not found',
        });
        return;
      }

      res.status(200).json({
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

export default minimartCustomerController;
