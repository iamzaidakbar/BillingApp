import Item from '../models/Item';
import { IItemDocument, CreateItemDTO, UpdateItemDTO } from '../types/item.types';
import { Types } from 'mongoose';
import { invalidateItemsCache } from '../middleware/cache';
import createNotification from '../utils/createNotification';

const LOW_STOCK_THRESHOLD = 5;

// Fields to select for list queries (exclude heavy fields if any)
const LIST_SELECT_FIELDS = '_id name categoryId unitPrice taxRate sku imageUrl isActive stockLevel createdAt updatedAt';

export const itemService = {
  /**
   * Get all items with optional filters
   * Uses lean() for better performance on read-only queries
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

    let itemsQuery = Item.find(query)
      .select(LIST_SELECT_FIELDS)
      .sort({ name: 1 })
      .lean(); // Use lean for faster queries

    if (filters.populate) {
      itemsQuery = itemsQuery.populate('categoryId', 'name');
    }

    return itemsQuery as unknown as Promise<IItemDocument[]>;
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
   * Get multiple items by IDs (optimized for sale creation)
   * Uses lean() and only selects required fields
   */
  async getByIds(ids: string[]): Promise<IItemDocument[]> {
    return Item.find({ _id: { $in: ids } })
      .select('_id name unitPrice taxRate stockLevel isActive')
      .lean() as unknown as Promise<IItemDocument[]>;
  },

  /**
   * Get items for sale validation (minimal fields, lean query)
   */
  async getForSale(ids: string[]): Promise<Pick<IItemDocument, '_id' | 'name' | 'unitPrice' | 'taxRate' | 'stockLevel' | 'isActive'>[]> {
    return Item.find({ _id: { $in: ids }, isActive: true })
      .select('_id name unitPrice taxRate stockLevel isActive')
      .lean() as unknown as Promise<Pick<IItemDocument, '_id' | 'name' | 'unitPrice' | 'taxRate' | 'stockLevel' | 'isActive'>[]>;
  },

  /**
   * Create a new item
   */
  async create(data: CreateItemDTO, createdBy?: string): Promise<IItemDocument> {
    const item = new Item({
      ...data,
      categoryId: new Types.ObjectId(data.categoryId),
      createdBy: createdBy ? new Types.ObjectId(createdBy) : undefined,
    });
    const saved = await item.save();
    // Invalidate cache
    invalidateItemsCache();
    return saved;
  },

  /**
   * Update an item by ID
   */
  async update(id: string, data: UpdateItemDTO, updatedBy?: string): Promise<IItemDocument | null> {
    const updateData: Record<string, unknown> = { ...data };

    if (data.categoryId) {
      updateData.categoryId = new Types.ObjectId(data.categoryId);
    }

    if (updatedBy) {
      updateData.updatedBy = new Types.ObjectId(updatedBy);
    }

    const result = await Item.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (result) {
      // Invalidate cache
      invalidateItemsCache();
    }

    return result;
  },

  /**
   * Soft delete an item (set isActive = false)
   */
  async softDelete(id: string): Promise<IItemDocument | null> {
    const result = await Item.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );

    if (result) {
      // Invalidate cache
      invalidateItemsCache();
    }

    return result;
  },

  /**
   * Update stock level
   */
  async updateStock(id: string, quantity: number): Promise<IItemDocument | null> {
    const updatedItem = await Item.findByIdAndUpdate(
      id,
      { $inc: { stockLevel: quantity } },
      { new: true }
    );

    // Check for low stock notification after update
    if (updatedItem && updatedItem.isActive && updatedItem.stockLevel < LOW_STOCK_THRESHOLD && updatedItem.stockLevel >= 0) {
      await createNotification(
        'low_stock',
        `Low stock alert: ${updatedItem.name} has only ${updatedItem.stockLevel} units left.`,
        'warning',
        { itemId: updatedItem._id.toString(), quantities: updatedItem.stockLevel }
      );
    }

    return updatedItem;
  },

  /**
   * Bulk update stock levels (optimized for sale creation)
   */
  async bulkUpdateStock(updates: Array<{ id: string; quantity: number }>): Promise<void> {
    const bulkOps = updates.map(({ id, quantity }) => ({
      updateOne: {
        filter: { _id: new Types.ObjectId(id) },
        update: { $inc: { stockLevel: quantity } },
      },
    }));

    if (bulkOps.length > 0) {
      await Item.bulkWrite(bulkOps);
      // Invalidate cache after bulk update
      invalidateItemsCache();

      // Check for low stock notifications after bulk update
      const itemIds = updates.map((u) => new Types.ObjectId(u.id));
      const items = await Item.find({ _id: { $in: itemIds }, isActive: true });
      
      for (const item of items) {
        const update = updates.find((u) => u.id === item._id.toString());
        if (update && item.stockLevel < LOW_STOCK_THRESHOLD && item.stockLevel >= 0) {
          await createNotification(
            'low_stock',
            `Low stock alert: ${item.name} has only ${item.stockLevel} units left.`,
            'warning',
            { itemId: item._id.toString(), quantities: item.stockLevel }
          );
        }
      }
    }
  },
};

export default itemService;
