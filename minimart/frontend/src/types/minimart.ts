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
