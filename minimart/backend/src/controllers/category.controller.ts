import { Request, Response } from 'express';
import categoryService from '../services/category.service';
import auditLogService from '../services/auditLog.service';
import { CreateCategoryDTO, UpdateCategoryDTO } from '../types/category.types';
import { AuthRequest } from '../types/auth.types';
import { getClientIp, getUserAgent } from '../utils/audit';

export const categoryController = {
  /**
   * GET /api/categories
   * List all categories
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.activeOnly === 'true';
      const categories = await categoryService.getAll(activeOnly);

      res.json({
        success: true,
        data: categories,
        count: categories.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch categories';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/categories/:id
   * Get a single category
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const category = await categoryService.getById(id);

      if (!category) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Category not found',
        });
        return;
      }

      res.json({
        success: true,
        data: category,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch category';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/categories
   * Create a new category
   */
  async create(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { name, order } = req.body as CreateCategoryDTO;

      // Validation
      if (!name || typeof name !== 'string' || name.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Name is required',
        });
        return;
      }

      if (order !== undefined && typeof order !== 'number') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Order must be a number',
        });
        return;
      }

      const category = await categoryService.create(
        {
          name: name.trim(),
          order,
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
            resourceType: 'Category',
            resourceId: category._id.toString(),
            changes: { after: { name: category.name } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.status(201).json({
        success: true,
        data: category,
        message: 'Category created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create category';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/categories/:id
   * Update a category
   */
  async update(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, order, isActive } = req.body as UpdateCategoryDTO;

      // Build update object with only provided fields
      const updateData: UpdateCategoryDTO = {};

      if (name !== undefined) {
        if (typeof name !== 'string' || name.trim() === '') {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Name must be a non-empty string',
          });
          return;
        }
        updateData.name = name.trim();
      }

      if (order !== undefined) {
        if (typeof order !== 'number') {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Order must be a number',
          });
          return;
        }
        updateData.order = order;
      }

      if (isActive !== undefined) {
        updateData.isActive = Boolean(isActive);
      }

      const category = await categoryService.update(id, updateData, req.admin?.adminId);

      if (!category) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Category not found',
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
            resourceType: 'Category',
            resourceId: category._id.toString(),
            changes: { after: updateData },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.json({
        success: true,
        data: category,
        message: 'Category updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update category';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * DELETE /api/categories/:id
   * Soft delete a category (set isActive = false)
   */
  async delete(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const category = await categoryService.softDelete(id);

      if (!category) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Category not found',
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
            resourceType: 'Category',
            resourceId: category._id.toString(),
            changes: { before: { name: category.name, isActive: true } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.json({
        success: true,
        data: category,
        message: 'Category deleted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete category';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default categoryController;

