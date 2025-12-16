import Purchase from '../models/Purchase';
import Sale from '../models/Sale';
import { IPurchaseDocument } from '../types/minimart.types';
import { ISaleDocument } from '../types/sale.types';

export const purchaseService = {
  /**
   * Get all purchases with populated customer and sale data (paginated)
   */
  async getAllPaginated(options: {
    search?: string;
    from?: Date;
    to?: Date;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: IPurchaseDocument[];
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  }> {
    const { search, from, to, status, page = 1, limit = 25 } = options;
    const skip = (page - 1) * limit;

    const query: any = {};

    // Date range filter
    if (from || to) {
      query.createdAt = {};
      if (from) {
        query.createdAt.$gte = from;
      }
      if (to) {
        query.createdAt.$lte = to;
      }
    }

    // Payment status filter
    if (status && ['paid', 'partial', 'unpaid'].includes(status)) {
      query.paymentStatus = status;
    }

    // Search filter - will be applied after population
    let searchRegex: RegExp | null = null;
    if (search && search.trim()) {
      searchRegex = new RegExp(search.trim(), 'i');
    }

    // Get total count first
    const totalCount = await Purchase.countDocuments(query);

    // Fetch purchases with pagination
    let purchases = await Purchase.find(query)
      .populate({
        path: 'customerId',
        select: 'fullName phone email address',
        model: 'MiniMartCustomer',
      })
      .populate({
        path: 'saleId',
        select: 'invoiceNumber items subtotal taxTotal discount total paymentMethod payments createdAt',
        model: 'Sale',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean() as unknown as (IPurchaseDocument & { customerId: any; saleId: any })[];

    // Apply search filter after population
    if (searchRegex) {
      purchases = purchases.filter((purchase: any) => {
        const customer = purchase.customerId;
        const customerName = customer?.fullName?.toLowerCase() || purchase.customerName?.toLowerCase() || '';
        const invoiceNumber = purchase.invoiceNumber?.toLowerCase() || '';
        const purchaseId = purchase._id.toString().toLowerCase();
        const searchLower = search!.toLowerCase();

        return (
          customerName.includes(searchLower) ||
          invoiceNumber.includes(searchLower) ||
          purchaseId.includes(searchLower)
        );
      });
    }

    // Recalculate totalCount if search was applied
    const finalTotalCount = searchRegex ? purchases.length : totalCount;

    return {
      data: purchases as any,
      page,
      limit,
      totalCount: finalTotalCount,
      totalPages: Math.ceil(finalTotalCount / limit) || 1,
    };
  },

  /**
   * Get all purchases with populated customer and sale data
   * @deprecated Use getAllPaginated instead
   */
  async getAll(): Promise<IPurchaseDocument[]> {
    const purchases = await Purchase.find()
      .populate({
        path: 'customerId',
        select: 'fullName phone email address',
        model: 'MiniMartCustomer',
      })
      .populate({
        path: 'saleId',
        select: 'invoiceNumber items subtotal taxTotal discount total paymentMethod payments createdAt',
        model: 'Sale',
      })
      .sort({ createdAt: -1 })
      .lean() as unknown as (IPurchaseDocument & { customerId: any; saleId: any })[];

    return purchases as any;
  },

  /**
   * Get purchase by ID
   */
  async getById(id: string): Promise<IPurchaseDocument | null> {
    return Purchase.findById(id)
      .populate('customerId', 'fullName phone email address')
      .populate('saleId')
      .lean() as unknown as Promise<IPurchaseDocument | null>;
  },

  /**
   * Get purchases by customer ID
   */
  async getByCustomerId(customerId: string): Promise<IPurchaseDocument[]> {
    return Purchase.find({ customerId })
      .populate('saleId')
      .sort({ createdAt: -1 })
      .lean() as unknown as Promise<IPurchaseDocument[]>;
  },

  /**
   * Create a purchase record from a sale
   */
  async createFromSale(sale: ISaleDocument, customerId?: string): Promise<IPurchaseDocument> {
    // Determine payment status based on sale payments
    let paymentStatus: 'paid' | 'partial' | 'unpaid' = 'paid';
    if (sale.payments && sale.payments.length > 0) {
      const totalPaid = sale.payments.reduce((sum, p) => sum + p.amount, 0);
      if (totalPaid < sale.total) {
        paymentStatus = totalPaid > 0 ? 'partial' : 'unpaid';
      }
    }

    // Get primary payment method
    const paymentMethod = sale.paymentMethod || (sale.payments && sale.payments.length > 0 ? sale.payments[0].method : 'CASH');

    const purchase = new Purchase({
      saleId: sale._id,
      customerId: customerId || undefined,
      customerName: sale.customerName,
      invoiceNumber: sale.invoiceNumber,
      totalAmount: sale.total,
      paymentStatus,
      paymentMethod,
    });

    return purchase.save();
  },
};

export default purchaseService;
