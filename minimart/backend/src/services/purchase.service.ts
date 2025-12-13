import Purchase from '../models/Purchase';
import Sale from '../models/Sale';
import { IPurchaseDocument } from '../types/minimart.types';
import { ISaleDocument } from '../types/sale.types';

export const purchaseService = {
  /**
   * Get all purchases with populated customer and sale data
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
