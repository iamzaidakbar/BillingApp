import { Item } from './index';

export interface BasketItem {
  itemId: string;
  name: string;
  unitPrice: number;
  taxRate: number;
  qty: number;
  lineTotal: number;
}

export interface Basket {
  items: BasketItem[];
  subtotal: number;
  taxTotal: number;
  total: number;
}

export interface SaleItem {
  itemId: string;
  qty: number;
}

export interface CreateSalePayload {
  items: SaleItem[];
  paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'OTHER';
  discount?: number;
  customerName?: string;
}

export interface SaleResponse {
  _id: string;
  invoiceNumber: string;
  items: {
    itemId: string;
    name: string;
    qty: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  taxTotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  customerName?: string;
  createdAt: string;
}

export interface POSItem extends Item {
  categoryName?: string;
}

