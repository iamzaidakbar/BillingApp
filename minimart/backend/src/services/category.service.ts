import Category from '../models/Category';
import { ICategoryDocument, CreateCategoryDTO, UpdateCategoryDTO } from '../types/category.types';

export const categoryService = {
  /**
   * Get all categories (optionally filter active only)
   */
  async getAll(activeOnly: boolean = false): Promise<ICategoryDocument[]> {
    const filter = activeOnly ? { isActive: true } : {};
    return Category.find(filter).sort({ order: 1, name: 1 });
  },

  /**
   * Get a single category by ID
   */
  async getById(id: string): Promise<ICategoryDocument | null> {
    return Category.findById(id);
  },

  /**
   * Create a new category
   */
  async create(data: CreateCategoryDTO): Promise<ICategoryDocument> {
    const category = new Category(data);
    return category.save();
  },

  /**
   * Update a category by ID
   */
  async update(id: string, data: UpdateCategoryDTO): Promise<ICategoryDocument | null> {
    return Category.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );
  },

  /**
   * Soft delete a category (set isActive = false)
   */
  async softDelete(id: string): Promise<ICategoryDocument | null> {
    return Category.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );
  },

  /**
   * Hard delete a category (permanent)
   */
  async hardDelete(id: string): Promise<ICategoryDocument | null> {
    return Category.findByIdAndDelete(id);
  },
};

export default categoryService;

