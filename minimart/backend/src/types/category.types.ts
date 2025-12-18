import { Document, Types } from 'mongoose';

export interface ICategory {
  name: string;
  order?: number;
  isActive: boolean;
}

export interface ICategoryDocument extends ICategory, Document {
  _id: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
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

