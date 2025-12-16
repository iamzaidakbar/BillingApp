import Invoice from '../models/Invoice';
import { IInvoiceDocument, CreateInvoiceDTO } from '../types/minimart.types';

export const invoiceService = {
  /**
   * Create a new invoice
   */
  async create(data: CreateInvoiceDTO): Promise<IInvoiceDocument> {
    const invoice = new Invoice({
      ...data,
      referenceId: data.referenceId,
    });
    return invoice.save();
  },

  /**
   * Get all invoices (paginated)
   */
  async getAllPaginated(options: {
    search?: string;
    type?: 'hotel' | 'minimart';
    from?: Date;
    to?: Date;
    page?: number;
    limit?: number;
  }): Promise<{
    data: IInvoiceDocument[];
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  }> {
    const { search, type, from, to, page = 1, limit = 25 } = options;
    const skip = (page - 1) * limit;

    const query: any = {};

    // Type filter
    if (type && ['hotel', 'minimart'].includes(type)) {
      query.type = type;
    }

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

    // Search filter - will be applied after fetching
    let searchRegex: RegExp | null = null;
    if (search && search.trim()) {
      searchRegex = new RegExp(search.trim(), 'i');
    }

    // Get total count first
    const totalCount = await Invoice.countDocuments(query);

    // Fetch invoices with pagination
    let invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean() as unknown as IInvoiceDocument[];

    // Apply search filter
    if (searchRegex) {
      invoices = invoices.filter((invoice: any) => {
        const invoiceNumber = invoice.invoiceNumber?.toLowerCase() || '';
        const customerName = invoice.customerName?.toLowerCase() || '';
        const customerPhone = invoice.customerPhone?.toLowerCase() || '';
        const searchLower = search!.toLowerCase();

        return (
          invoiceNumber.includes(searchLower) ||
          customerName.includes(searchLower) ||
          customerPhone.includes(searchLower)
        );
      });
    }

    // Recalculate totalCount if search was applied
    const finalTotalCount = searchRegex ? invoices.length : totalCount;

    return {
      data: invoices,
      page,
      limit,
      totalCount: finalTotalCount,
      totalPages: Math.ceil(finalTotalCount / limit) || 1,
    };
  },

  /**
   * Get all invoices
   * @deprecated Use getAllPaginated instead
   */
  async getAll(): Promise<IInvoiceDocument[]> {
    return Invoice.find().sort({ createdAt: -1 }).lean() as unknown as Promise<IInvoiceDocument[]>;
  },

  /**
   * Get invoice by ID
   */
  async getById(id: string): Promise<IInvoiceDocument | null> {
    return Invoice.findById(id).lean() as unknown as Promise<IInvoiceDocument | null>;
  },

  /**
   * Get invoice by invoice number
   */
  async getByInvoiceNumber(invoiceNumber: string): Promise<IInvoiceDocument | null> {
    return Invoice.findOne({ invoiceNumber }).lean() as unknown as Promise<IInvoiceDocument | null>;
  },

  /**
   * Get invoices by type
   */
  async getByType(type: 'hotel' | 'minimart'): Promise<IInvoiceDocument[]> {
    return Invoice.find({ type }).sort({ createdAt: -1 }).lean() as unknown as Promise<IInvoiceDocument[]>;
  },

  /**
   * Delete invoice by ID
   */
  async delete(id: string): Promise<IInvoiceDocument | null> {
    return Invoice.findByIdAndDelete(id);
  },
};

export default invoiceService;
