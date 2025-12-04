import { Item } from './index';

export interface BasketItem {
  itemId: string;
  name: string;
  unitPrice: number;
  taxRate: number;
  qty: number;
  lineTotal: number;
  stockLevel: number; // Track available stock for validation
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

// Payment for split payment support
export interface Payment {
  method: 'CASH' | 'CARD' | 'UPI' | 'OTHER';
  amount: number;
  reference?: string;
}

export interface CreateSalePayload {
  items: SaleItem[];
  paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'OTHER';
  payments?: Payment[];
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
  payments?: Payment[];
  customerName?: string;
  createdAt: string;
  change?: number;
}

export interface POSItem extends Item {
  categoryName?: string;
}

// Stock validation result
export interface StockValidation {
  isValid: boolean;
  itemName?: string;
  available?: number;
  requested?: number;
}
