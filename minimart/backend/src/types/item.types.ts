import { Document, Types } from 'mongoose';

export interface IItem {
  name: string;
  categoryId: Types.ObjectId;
  unitPrice: number;
  taxRate: number;
  sku?: string;
  imageUrl?: string;
  isActive: boolean;
  stockLevel: number;
}

export interface IItemDocument extends IItem, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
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

