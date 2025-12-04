import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { Item, Category } from '../../types';

const itemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  categoryId: z.string().min(1, 'Category is required'),
  unitPrice: z.coerce.number().min(0, 'Price must be non-negative'),
  taxRate: z.coerce.number().min(0).max(100, 'Tax rate must be 0-100').optional(),
  sku: z.string().max(50).optional(),
  stockLevel: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

type ItemFormData = z.infer<typeof itemSchema>;

interface ItemFormProps {
  item?: Item | null;
  categories: Category[];
  onSubmit: (data: ItemFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ItemForm({ item, categories, onSubmit, onCancel, isLoading }: ItemFormProps) {
  const getCategoryId = () => {
    if (!item) return '';
    if (typeof item.categoryId === 'string') return item.categoryId;
    return item.categoryId._id;
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name || '',
      categoryId: getCategoryId(),
      unitPrice: item?.unitPrice || 0,
      taxRate: item?.taxRate || 0,
      sku: item?.sku || '',
      stockLevel: item?.stockLevel || 0,
      isActive: item?.isActive ?? true,
    },
  });

  const activeCategories = categories.filter((cat) => cat.isActive);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-slate-900 rounded-2xl w-full max-w-lg border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-700 sticky top-0 bg-slate-900 z-10">
          <h3 className="text-lg sm:text-xl font-semibold text-white">
            {item ? 'Edit Item' : 'Add Item'}
          </h3>
          <button
            onClick={onCancel}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Name Field */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Item Name <span className="text-red-400">*</span>
            </label>
            <input
              {...register('name')}
              type="text"
              placeholder="e.g., Coca Cola 500ml"
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-sm sm:text-base ${
                errors.name ? 'border-red-500' : 'border-slate-700'
              }`}
            />
            {errors.name && (
              <p className="mt-2 text-sm text-red-400">{errors.name.message}</p>
            )}
          </div>

          {/* Category Field */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Category <span className="text-red-400">*</span>
            </label>
            <select
              {...register('categoryId')}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-800 border rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-sm sm:text-base ${
                errors.categoryId ? 'border-red-500' : 'border-slate-700'
              }`}
            >
              <option value="">Select a category</option>
              {activeCategories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="mt-2 text-sm text-red-400">{errors.categoryId.message}</p>
            )}
          </div>

          {/* Price and Tax Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Unit Price Field */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Unit Price <span className="text-red-400">*</span>
              </label>
              <input
                {...register('unitPrice')}
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-sm sm:text-base ${
                  errors.unitPrice ? 'border-red-500' : 'border-slate-700'
                }`}
              />
              {errors.unitPrice && (
                <p className="mt-2 text-sm text-red-400">{errors.unitPrice.message}</p>
              )}
            </div>

            {/* Tax Rate Field */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Tax Rate (%)
              </label>
              <input
                {...register('taxRate')}
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="0"
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-sm sm:text-base ${
                  errors.taxRate ? 'border-red-500' : 'border-slate-700'
                }`}
              />
              {errors.taxRate && (
                <p className="mt-2 text-sm text-red-400">{errors.taxRate.message}</p>
              )}
            </div>
          </div>

          {/* SKU and Stock Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* SKU Field */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                SKU
              </label>
              <input
                {...register('sku')}
                type="text"
                placeholder="e.g., BEV001"
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-sm sm:text-base ${
                  errors.sku ? 'border-red-500' : 'border-slate-700'
                }`}
              />
              {errors.sku && (
                <p className="mt-2 text-sm text-red-400">{errors.sku.message}</p>
              )}
            </div>

            {/* Stock Level Field */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Stock Level
              </label>
              <input
                {...register('stockLevel')}
                type="number"
                min="0"
                placeholder="0"
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] text-sm sm:text-base ${
                  errors.stockLevel ? 'border-red-500' : 'border-slate-700'
                }`}
              />
              {errors.stockLevel && (
                <p className="mt-2 text-sm text-red-400">{errors.stockLevel.message}</p>
              )}
            </div>
          </div>

          {/* Active Toggle (only for editing) */}
          {item && (
            <div className="flex items-center gap-3 p-4 bg-slate-800/50 rounded-xl">
              <input
                {...register('isActive')}
                type="checkbox"
                id="isActive"
                className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500/50"
              />
              <label htmlFor="isActive" className="text-slate-300 cursor-pointer">
                Item is active and available for sale
              </label>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-xl transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors min-h-[44px]"
            >
              {isLoading ? 'Saving...' : item ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ItemForm;

