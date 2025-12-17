import crypto from 'crypto';
import { Types } from 'mongoose';
import Sale from '../models/Sale';
import Item from '../models/Item';
import itemService from './item.service';
import { ISaleDocument, CreateSaleDTO, ISaleItem, IPayment, CreateSaleResponse } from '../types/sale.types';
import { IItemDocument } from '../types/item.types';
import { invalidateReportsCache } from '../middleware/cache';
import createNotification from '../utils/createNotification';

const HIGH_SALE_THRESHOLD = 2000;

const VALID_PAYMENT_METHODS = ['CASH', 'UPI', 'CARD', 'WALLET', 'OTHER'] as const;

export const saleService = {
  /**
   * Create a new sale with split payment support
   * Optimized for performance:
   * - Single query to fetch all items
   * - Bulk stock update
   * - Minimal field selection
   */
  async create(data: CreateSaleDTO, createdBy?: string): Promise<CreateSaleResponse> {
    const startTime = Date.now();

    // Fetch all items from DB in a single query with minimal fields
    const itemIds = data.items.map((item) => item.itemId);
    const dbItems = await itemService.getForSale(itemIds);

    const fetchTime = Date.now() - startTime;
    if (fetchTime > 100) {
      console.log(`[PERF] Sale item fetch: ${fetchTime}ms for ${itemIds.length} items`);
    }

    // Create a map for quick lookup
    const itemMap = new Map<string, typeof dbItems[0]>();
    dbItems.forEach((item) => {
      itemMap.set(item._id.toString(), item);
    });

    // Validate all items exist and are active
    for (const saleItem of data.items) {
      const dbItem = itemMap.get(saleItem.itemId);
      if (!dbItem) {
        throw new Error(`Item with ID ${saleItem.itemId} not found or inactive`);
      }
    }

    // Validate stock levels (all at once before processing)
    const stockErrors: string[] = [];
    for (const saleItem of data.items) {
      const dbItem = itemMap.get(saleItem.itemId)!;
      if (dbItem.stockLevel < saleItem.qty) {
        stockErrors.push(
          `Insufficient stock for "${dbItem.name}". Available: ${dbItem.stockLevel}, Requested: ${saleItem.qty}`
        );
      }
    }
    if (stockErrors.length > 0) {
      throw new Error(stockErrors.join('; '));
    }

    // Calculate sale items with line totals (single pass)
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
    const total = Math.round((subtotal + taxTotal - discount) * 100) / 100;

    // Handle payments - backward compatibility
    let payments: IPayment[] = [];
    let primaryPaymentMethod = 'CASH';

    if (data.payments && data.payments.length > 0) {
      // Validate each payment
      for (const payment of data.payments) {
        if (!VALID_PAYMENT_METHODS.includes(payment.method)) {
          throw new Error(`Invalid payment method: ${payment.method}. Must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`);
        }
        if (typeof payment.amount !== 'number' || payment.amount <= 0) {
          throw new Error('Each payment must have a positive amount');
        }
      }

      payments = data.payments.map(p => ({
        method: p.method,
        amount: Math.round(p.amount * 100) / 100,
        reference: p.reference?.trim() || undefined,
      }));

      // Determine primary payment method (highest amount)
      const primaryPayment = payments.reduce((a, b) => a.amount > b.amount ? a : b);
      primaryPaymentMethod = primaryPayment.method;
    } else if (data.paymentMethod) {
      // Backward compatibility: single payment method
      if (!VALID_PAYMENT_METHODS.includes(data.paymentMethod as typeof VALID_PAYMENT_METHODS[number])) {
        throw new Error(`Invalid payment method: ${data.paymentMethod}. Must be one of: ${VALID_PAYMENT_METHODS.join(', ')}`);
      }
      payments = [{
        method: data.paymentMethod as IPayment['method'],
        amount: total,
      }];
      primaryPaymentMethod = data.paymentMethod;
    } else {
      throw new Error('Payment information is required (either payments array or paymentMethod)');
    }

    // Calculate sum of payments
    const sumPayments = payments.reduce((sum, p) => sum + p.amount, 0);

    // Validate payment sufficiency
    if (sumPayments < total) {
      const remaining = Math.round((total - sumPayments) * 100) / 100;
      throw new Error(`Insufficient payment. Total: ${total}, Paid: ${sumPayments}, Remaining: ${remaining}`);
    }

    // Calculate change
    const changeGiven = Math.round(Math.max(0, sumPayments - total) * 100) / 100;

    // Generate unique invoice number
    const invoiceNumber = `INV-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    // Create sale document
    const sale = new Sale({
      invoiceNumber,
      items: saleItems,
      subtotal: Math.round(subtotal * 100) / 100,
      taxTotal: Math.round(taxTotal * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      total,
      paymentMethod: primaryPaymentMethod,
      payments,
      changeGiven,
      customerName: data.customerName.trim(),
      createdBy: createdBy ? new Types.ObjectId(createdBy) : undefined,
    });

    // Save the sale
    const savedSale = await sale.save();

    // Create invoice record
    try {
      const Invoice = (await import('../models/Invoice')).default;
      await Invoice.create({
        invoiceNumber: savedSale.invoiceNumber,
        type: 'minimart',
        customerName: data.customerName.trim(),
        customerPhone: data.customerPhone,
        totalAmount: total,
        status: 'pending',
        referenceId: savedSale._id,
      });
    } catch (error) {
      // Don't fail sale if invoice creation fails
      console.error('[SALE] Failed to create invoice:', error);
    }

    // Create or update MiniMart customer (separate from Hotel customers)
    let customerId: string | undefined;
    if (data.customerName && data.customerName.trim()) {
      try {
        const minimartCustomerService = (await import('./minimart-customer.service')).default;
        const normalizedName = data.customerName.trim();
        
        // Try to find existing MiniMart customer by name or phone
        let customer = await minimartCustomerService.findByNameOrPhone(normalizedName, data.customerPhone);
        
        if (customer) {
          customerId = customer._id.toString();
          // Update existing MiniMart customer
          await minimartCustomerService.incrementOrder(customerId, total);
          
          // Update phone if provided and different
          if (data.customerPhone && customer.phone !== data.customerPhone) {
            await minimartCustomerService.update(customerId, { phone: data.customerPhone });
          }
        } else {
          // Create new MiniMart customer
          const tempPhone = data.customerPhone || `TEMP-POS-${Date.now()}`;
          
          const newCustomer = await minimartCustomerService.create({
            fullName: normalizedName,
            phone: tempPhone,
          });
          
          customerId = newCustomer._id.toString();
          // Increment order count and total spent
          await minimartCustomerService.incrementOrder(customerId, total);
        }
      } catch (error) {
        // Don't fail the sale if customer creation fails
        console.error('[SALE] Failed to create/update MiniMart customer:', error);
      }
    }

    // Create purchase record
    try {
      const purchaseService = (await import('./purchase.service')).default;
      await purchaseService.createFromSale(savedSale, customerId);
    } catch (error) {
      // Don't fail sale if purchase creation fails
      console.error('[SALE] Failed to create purchase:', error);
    }

    // Deduct stock levels using bulk operation
    const stockUpdates = data.items.map(saleItem => ({
      id: saleItem.itemId,
      quantity: -saleItem.qty,
    }));
    await itemService.bulkUpdateStock(stockUpdates);

    // Invalidate report cache since we have new sale data
    invalidateReportsCache();

    // Check for high-value sale notification
    if (total >= HIGH_SALE_THRESHOLD) {
      await createNotification(
        'high_sale',
        `High-value sale: ₹${total.toLocaleString()} made by ${data.customerName || 'Customer'}.`,
        'info',
        { saleId: savedSale._id.toString() }
      );
    }

    const totalTime = Date.now() - startTime;
    if (totalTime > 200) {
      console.log(`[PERF] Sale creation total: ${totalTime}ms`);
    }

    return {
      sale: savedSale,
      changeGiven,
    };
  },

  /**
   * Get all sales with optional pagination
   * Uses lean queries for better performance
   */
  async getAll(options: {
    page?: number;
    limit?: number;
    startDate?: Date;
    endDate?: Date;
  } = {}): Promise<{ sales: ISaleDocument[]; total: number }> {
    const { page = 1, limit = 50, startDate, endDate } = options;
    const skip = (page - 1) * limit;

    // Cap limit to prevent excessive queries
    const cappedLimit = Math.min(limit, 100);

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

    // Use Promise.all for concurrent queries
    const [sales, total] = await Promise.all([
      Sale.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(cappedLimit)
        .lean() as unknown as Promise<ISaleDocument[]>,
      Sale.countDocuments(query),
    ]);

    return { sales, total };
  },

  /**
   * Get a single sale by ID
   */
  async getById(id: string): Promise<ISaleDocument | null> {
    return Sale.findById(id).lean() as unknown as Promise<ISaleDocument | null>;
  },

  /**
   * Get sale by invoice number
   */
  async getByInvoiceNumber(invoiceNumber: string): Promise<ISaleDocument | null> {
    return Sale.findOne({ invoiceNumber }).lean() as unknown as Promise<ISaleDocument | null>;
  },
};

export default saleService;
