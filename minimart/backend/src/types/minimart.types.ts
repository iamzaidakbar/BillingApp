import { Document, Types } from 'mongoose';

// ============================================
// MiniMart Customer Types
// ============================================

export interface IMiniMartCustomer {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  totalOrders?: number;
  totalSpent?: number;
}

export interface IMiniMartCustomerDocument extends IMiniMartCustomer, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateMiniMartCustomerDTO {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface UpdateMiniMartCustomerDTO {
  fullName?: string;
  phone?: string;
  email?: string;
  address?: string;
}

// ============================================
// Invoice Types
// ============================================

export interface IInvoice {
  invoiceNumber: string;
  type: 'hotel' | 'minimart';
  customerName: string;
  customerPhone?: string;
  totalAmount: number;
  referenceId: Types.ObjectId; // bookingId or posSaleId
  createdAt: Date;
}

export interface IInvoiceDocument extends IInvoice, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  updatedAt: Date;
}

export interface CreateInvoiceDTO {
  invoiceNumber: string;
  type: 'hotel' | 'minimart';
  customerName: string;
  customerPhone?: string;
  totalAmount: number;
  referenceId: string;
}

// ============================================
// Purchase Types
// ============================================

export interface IPurchase {
  saleId: Types.ObjectId;
  customerId?: Types.ObjectId;
  customerName: string;
  customerPhone?: string;
  invoiceNumber: string;
  totalAmount: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER';
  createdAt: Date;
}

export interface IPurchaseDocument extends IPurchase, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  updatedAt: Date;
}
