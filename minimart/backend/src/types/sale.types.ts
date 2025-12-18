import { Document, Types } from 'mongoose';

// Payment type for split payment support
export type PaymentMethodType = 'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER';

export interface IPayment {
  method: PaymentMethodType;
  amount: number;
  reference?: string;
}

export interface ISaleItem {
  itemId: Types.ObjectId;
  name: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ISale {
  invoiceNumber: string;
  items: ISaleItem[];
  subtotal: number;
  taxTotal: number;
  discount: number;
  total: number;
  paymentMethod: string; // Primary payment method (kept for backward compatibility)
  payments: IPayment[]; // Split payments array
  changeGiven: number;
  customerName: string;
}

export interface ISaleDocument extends ISale, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSaleItemDTO {
  itemId: string;
  qty: number;
}

// Payment input from request
export interface PaymentDTO {
  method: PaymentMethodType;
  amount: number;
  reference?: string;
}

export interface CreateSaleDTO {
  items: CreateSaleItemDTO[];
  paymentMethod?: string; // Optional for backward compatibility
  payments?: PaymentDTO[]; // New split payments array
  discount?: number;
  customerName: string;
  customerPhone?: string; // Optional phone number for customer creation
}

// Response type
export interface CreateSaleResponse {
  sale: ISaleDocument;
  changeGiven: number;
}
