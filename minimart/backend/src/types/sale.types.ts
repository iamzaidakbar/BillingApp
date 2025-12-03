import { Document, Types } from 'mongoose';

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
  paymentMethod: string;
  customerName?: string;
}

export interface ISaleDocument extends ISale, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSaleItemDTO {
  itemId: string;
  qty: number;
}

export interface CreateSaleDTO {
  items: CreateSaleItemDTO[];
  paymentMethod: string;
  discount?: number;
  customerName?: string;
}

