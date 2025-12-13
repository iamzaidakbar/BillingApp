import Invoice from '../models/Invoice';
import { IInvoiceDocument, CreateInvoiceDTO, UpdateInvoiceStatusDTO } from '../types/minimart.types';

export const invoiceService = {
  /**
   * Create a new invoice
   */
  async create(data: CreateInvoiceDTO): Promise<IInvoiceDocument> {
    const invoice = new Invoice({
      ...data,
      referenceId: data.referenceId,
      status: 'pending',
    });
    return invoice.save();
  },

  /**
   * Get all invoices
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
   * Get invoices by status
   */
  async getByStatus(status: 'pending' | 'sent'): Promise<IInvoiceDocument[]> {
    return Invoice.find({ status }).sort({ createdAt: -1 }).lean() as unknown as Promise<IInvoiceDocument[]>;
  },

  /**
   * Update invoice status
   */
  async updateStatus(id: string, data: UpdateInvoiceStatusDTO): Promise<IInvoiceDocument | null> {
    return Invoice.findByIdAndUpdate(id, { $set: { status: data.status } }, { new: true, runValidators: true });
  },

  /**
   * Delete invoice by ID
   */
  async delete(id: string): Promise<IInvoiceDocument | null> {
    return Invoice.findByIdAndDelete(id);
  },
};

export default invoiceService;
