import Category from '../models/Category';
import { ICategoryDocument, CreateCategoryDTO, UpdateCategoryDTO } from '../types/category.types';
import { invalidateCategoriesCache } from '../middleware/cache';
import { Types } from 'mongoose';

export const categoryService = {
  /**
   * Get all categories (optionally filter active only)
   * Uses lean queries for better performance
   */
  async getAll(activeOnly: boolean = false): Promise<ICategoryDocument[]> {
    const filter = activeOnly ? { isActive: true } : {};
    return Category.find(filter)
      .sort({ order: 1, name: 1 })
      .lean() as unknown as Promise<ICategoryDocument[]>;
  },

  /**
   * Get a single category by ID
   */
  async getById(id: string): Promise<ICategoryDocument | null> {
    return Category.findById(id).lean() as unknown as Promise<ICategoryDocument | null>;
  },

  /**
   * Create a new category
   */
  async create(data: CreateCategoryDTO, createdBy?: string): Promise<ICategoryDocument> {
    const category = new Category({
      ...data,
      createdBy: createdBy ? new Types.ObjectId(createdBy) : undefined,
    });
    const saved = await category.save();
    // Invalidate cache
    invalidateCategoriesCache();
    return saved;
  },

  /**
   * Update a category by ID
   */
  async update(id: string, data: UpdateCategoryDTO, updatedBy?: string): Promise<ICategoryDocument | null> {
    const updateData: any = { ...data };
    if (updatedBy) {
      updateData.updatedBy = new Types.ObjectId(updatedBy);
    }
    const result = await Category.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );
    if (result) {
      // Invalidate cache
      invalidateCategoriesCache();
    }
    return result;
  },

  /**
   * Soft delete a category (set isActive = false)
   */
  async softDelete(id: string): Promise<ICategoryDocument | null> {
    const result = await Category.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );
    if (result) {
      // Invalidate cache
      invalidateCategoriesCache();
    }
    return result;
  },

  /**
   * Hard delete a category (permanent)
   */
  async hardDelete(id: string): Promise<ICategoryDocument | null> {
    const result = await Category.findByIdAndDelete(id);
    if (result) {
      // Invalidate cache
      invalidateCategoriesCache();
    }
    return result;
  },
};

export default categoryService;
