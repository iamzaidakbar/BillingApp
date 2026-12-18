import { Request, Response } from 'express';
import itemService from '../services/item.service';
import auditLogService from '../services/auditLog.service';
import { CreateItemDTO, UpdateItemDTO } from '../types/item.types';
import { AuthRequest } from '../types/auth.types';
import { getClientIp, getUserAgent } from '../utils/audit';

export const itemController = {
  /**
   * GET /api/items
   * List all items with optional filters
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { categoryId, activeOnly, populate } = req.query;

      const items = await itemService.getAll({
        categoryId: categoryId as string | undefined,
        activeOnly: activeOnly === 'true',
        populate: populate !== 'false', // Default to true
      });

      res.json({
        success: true,
        data: items,
        count: items.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch items';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * GET /api/items/:id
   * Get a single item
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const populate = req.query.populate !== 'false';

      const item = await itemService.getById(id, populate);

      if (!item) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Item not found',
        });
        return;
      }

      res.json({
        success: true,
        data: item,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch item';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * POST /api/items
   * Create a new item
   */
  async create(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { name, categoryId, unitPrice, taxRate, sku, imageUrl, stockLevel } = req.body as CreateItemDTO;

      // Validation
      if (!name || typeof name !== 'string' || name.trim() === '') {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Name is required',
        });
        return;
      }

      if (!categoryId) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Category ID is required',
        });
        return;
      }

      if (unitPrice === undefined || typeof unitPrice !== 'number' || unitPrice < 0) {
        res.status(400).json({
          success: false,
          error: 'Validation Error',
          message: 'Unit price is required and must be a non-negative number',
        });
        return;
      }

      const item = await itemService.create(
        {
          name: name.trim(),
          categoryId,
          unitPrice,
          taxRate: taxRate ?? 0,
          sku: sku?.trim(),
          imageUrl: typeof imageUrl === 'string' ? imageUrl.trim() : undefined,
          stockLevel: stockLevel ?? 0,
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
            resourceType: 'Item',
            resourceId: item._id.toString(),
            changes: { after: { name: item.name, unitPrice: item.unitPrice } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.status(201).json({
        success: true,
        data: item,
        message: 'Item created successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create item';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * PUT /api/items/:id
   * Update an item
   */
  async update(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, categoryId, unitPrice, taxRate, sku, imageUrl, isActive, stockLevel } = req.body as UpdateItemDTO;

      // Build update object with only provided fields
      const updateData: UpdateItemDTO = {};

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

      if (categoryId !== undefined) {
        updateData.categoryId = categoryId;
      }

      if (unitPrice !== undefined) {
        if (typeof unitPrice !== 'number' || unitPrice < 0) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Unit price must be a non-negative number',
          });
          return;
        }
        updateData.unitPrice = unitPrice;
      }

      if (taxRate !== undefined) {
        if (typeof taxRate !== 'number' || taxRate < 0 || taxRate > 100) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Tax rate must be a number between 0 and 100',
          });
          return;
        }
        updateData.taxRate = taxRate;
      }

      if (sku !== undefined) {
        updateData.sku = sku?.trim();
      }

      if (imageUrl !== undefined) {
        updateData.imageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : undefined;
      }

      if (isActive !== undefined) {
        updateData.isActive = Boolean(isActive);
      }

      if (stockLevel !== undefined) {
        if (typeof stockLevel !== 'number' || stockLevel < 0) {
          res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: 'Stock level must be a non-negative number',
          });
          return;
        }
        updateData.stockLevel = stockLevel;
      }

      const item = await itemService.update(id, updateData, req.admin?.adminId);

      if (!item) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Item not found',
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
            resourceType: 'Item',
            resourceId: item._id.toString(),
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
        data: item,
        message: 'Item updated successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update item';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },

  /**
   * DELETE /api/items/:id
   * Soft delete an item (set isActive = false)
   */
  async delete(req: Request & AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const item = await itemService.softDelete(id);

      if (!item) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: 'Item not found',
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
            resourceType: 'Item',
            resourceId: item._id.toString(),
            changes: { before: { name: item.name, isActive: true } },
            ipAddress: getClientIp(req),
            userAgent: getUserAgent(req),
          });
        } catch (auditError) {
          console.error('Failed to log audit action:', auditError);
        }
      }

      res.json({
        success: true,
        data: item,
        message: 'Item deleted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete item';
      res.status(500).json({
        success: false,
        error: 'Server Error',
        message,
      });
    }
  },
};

export default itemController;

