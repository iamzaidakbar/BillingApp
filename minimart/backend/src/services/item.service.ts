import Item from '../models/Item';
import { IItemDocument, CreateItemDTO, UpdateItemDTO } from '../types/item.types';
import { Types } from 'mongoose';

export const itemService = {
  /**
   * Get all items with optional filters
   */
  async getAll(filters: {
    categoryId?: string;
    activeOnly?: boolean;
    populate?: boolean;
  } = {}): Promise<IItemDocument[]> {
    const query: Record<string, unknown> = {};

    if (filters.categoryId) {
      query.categoryId = new Types.ObjectId(filters.categoryId);
    }

    if (filters.activeOnly) {
      query.isActive = true;
    }

    let itemsQuery = Item.find(query).sort({ name: 1 });

    if (filters.populate) {
      itemsQuery = itemsQuery.populate('categoryId', 'name');
    }

    return itemsQuery;
  },

  /**
   * Get a single item by ID
   */
  async getById(id: string, populate: boolean = false): Promise<IItemDocument | null> {
    let query = Item.findById(id);

    if (populate) {
      query = query.populate('categoryId', 'name');
    }

    return query;
  },

  /**
   * Get multiple items by IDs
   */
  async getByIds(ids: string[]): Promise<IItemDocument[]> {
    return Item.find({ _id: { $in: ids } });
  },

  /**
   * Create a new item
   */
  async create(data: CreateItemDTO): Promise<IItemDocument> {
    const item = new Item({
      ...data,
      categoryId: new Types.ObjectId(data.categoryId),
    });
    return item.save();
  },

  /**
   * Update an item by ID
   */
  async update(id: string, data: UpdateItemDTO): Promise<IItemDocument | null> {
    const updateData: Record<string, unknown> = { ...data };

    if (data.categoryId) {
      updateData.categoryId = new Types.ObjectId(data.categoryId);
    }

    return Item.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );
  },

  /**
   * Soft delete an item (set isActive = false)
   */
  async softDelete(id: string): Promise<IItemDocument | null> {
    return Item.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );
  },

  /**
   * Update stock level
   */
  async updateStock(id: string, quantity: number): Promise<IItemDocument | null> {
    return Item.findByIdAndUpdate(
      id,
      { $inc: { stockLevel: quantity } },
      { new: true }
    );
  },
};

export default itemService;

