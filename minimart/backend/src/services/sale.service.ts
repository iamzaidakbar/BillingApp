import crypto from 'crypto';
import Sale from '../models/Sale';
import Item from '../models/Item';
import { ISaleDocument, CreateSaleDTO, ISaleItem } from '../types/sale.types';
import { IItemDocument } from '../types/item.types';

export const saleService = {
  /**
   * Create a new sale
   */
  async create(data: CreateSaleDTO): Promise<ISaleDocument> {
    // Fetch all items from DB
    const itemIds = data.items.map((item) => item.itemId);
    const dbItems = await Item.find({ _id: { $in: itemIds }, isActive: true });

    // Create a map for quick lookup
    const itemMap = new Map<string, IItemDocument>();
    dbItems.forEach((item) => {
      itemMap.set(item._id.toString(), item);
    });

    // Validate all items exist
    for (const saleItem of data.items) {
      if (!itemMap.has(saleItem.itemId)) {
        throw new Error(`Item with ID ${saleItem.itemId} not found or inactive`);
      }
    }

    // Validate stock levels
    for (const saleItem of data.items) {
      const dbItem = itemMap.get(saleItem.itemId)!;
      if (dbItem.stockLevel < saleItem.qty) {
        throw new Error(
          `Insufficient stock for "${dbItem.name}". Available: ${dbItem.stockLevel}, Requested: ${saleItem.qty}`
        );
      }
    }

    // Calculate sale items with line totals
    const saleItems: ISaleItem[] = [];
    let subtotal = 0;
    let taxTotal = 0;

    for (const saleItem of data.items) {
      const dbItem = itemMap.get(saleItem.itemId)!;
      const lineTotal = saleItem.qty * dbItem.unitPrice;
      const lineTax = lineTotal * (dbItem.taxRate / 100);

      saleItems.push({
        itemId: dbItem._id,
        name: dbItem.name,
        qty: saleItem.qty,
        unitPrice: dbItem.unitPrice,
        lineTotal: lineTotal,
      });

      subtotal += lineTotal;
      taxTotal += lineTax;
    }

    // Apply discount
    const discount = data.discount || 0;

    // Calculate total
    const total = subtotal + taxTotal - discount;

    // Generate unique invoice number
    const invoiceNumber = `INV-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    // Create sale document
    const sale = new Sale({
      invoiceNumber,
      items: saleItems,
      subtotal: Math.round(subtotal * 100) / 100,
      taxTotal: Math.round(taxTotal * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      total: Math.round(total * 100) / 100,
      paymentMethod: data.paymentMethod,
      customerName: data.customerName?.trim() || undefined,
    });

    // Save the sale
    const savedSale = await sale.save();

    // Deduct stock levels
    for (const saleItem of data.items) {
      await Item.findByIdAndUpdate(saleItem.itemId, {
        $inc: { stockLevel: -saleItem.qty },
      });
    }

    return savedSale;
  },

  /**
   * Get all sales with optional pagination
   */
  async getAll(options: {
    page?: number;
    limit?: number;
    startDate?: Date;
    endDate?: Date;
  } = {}): Promise<{ sales: ISaleDocument[]; total: number }> {
    const { page = 1, limit = 50, startDate, endDate } = options;
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {};

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        (query.createdAt as Record<string, Date>).$gte = startDate;
      }
      if (endDate) {
        (query.createdAt as Record<string, Date>).$lte = endDate;
      }
    }

    const [sales, total] = await Promise.all([
      Sale.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Sale.countDocuments(query),
    ]);

    return { sales, total };
  },

  /**
   * Get a single sale by ID
   */
  async getById(id: string): Promise<ISaleDocument | null> {
    return Sale.findById(id);
  },

  /**
   * Get sale by invoice number
   */
  async getByInvoiceNumber(invoiceNumber: string): Promise<ISaleDocument | null> {
    return Sale.findOne({ invoiceNumber });
  },
};

export default saleService;
