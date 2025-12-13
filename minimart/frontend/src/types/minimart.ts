// MiniMart Customer Types
export interface MiniMartCustomer {
  _id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  totalOrders?: number;
  totalSpent?: number;
  createdAt: string;
  updatedAt: string;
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

// Invoice Types
export interface Invoice {
  _id: string;
  invoiceNumber: string;
  type: 'hotel' | 'minimart';
  customerName: string;
  customerPhone?: string;
  totalAmount: number;
  status: 'pending' | 'sent';
  referenceId: string; // bookingId or posSaleId
  createdAt: string;
  updatedAt: string;
}

export interface UpdateInvoiceStatusDTO {
  status: 'pending' | 'sent';
}

// Purchase Types
export interface Purchase {
  _id: string;
  saleId: string | {
    _id: string;
    invoiceNumber: string;
    items: Array<{
      itemId: string;
      name: string;
      qty: number;
      unitPrice: number;
      lineTotal: number;
    }>;
    subtotal: number;
    taxTotal: number;
    discount: number;
    total: number;
    paymentMethod: string;
    payments: Array<{
      method: string;
      amount: number;
      reference?: string;
    }>;
    createdAt: string;
  };
  customerId?: string | {
    _id: string;
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
  };
  customerName: string;
  customerPhone?: string;
  invoiceNumber: string;
  totalAmount: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'OTHER';
  createdAt: string;
  updatedAt: string;
}
