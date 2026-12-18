// Category types
export interface Category {
  _id: string;
  name: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryDTO {
  name: string;
  order?: number;
}

export interface UpdateCategoryDTO {
  name?: string;
  order?: number;
  isActive?: boolean;
}

// Item types
export interface Item {
  _id: string;
  name: string;
  categoryId: Category | string;
  unitPrice: number;
  taxRate: number;
  sku?: string;
  imageUrl?: string;
  isActive: boolean;
  stockLevel: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemDTO {
  name: string;
  categoryId: string;
  unitPrice: number;
  taxRate?: number;
  sku?: string;
  imageUrl?: string;
  stockLevel?: number;
}

export interface UpdateItemDTO {
  name?: string;
  categoryId?: string;
  unitPrice?: number;
  taxRate?: number;
  sku?: string;
  imageUrl?: string;
  isActive?: boolean;
  stockLevel?: number;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  count?: number;
}

