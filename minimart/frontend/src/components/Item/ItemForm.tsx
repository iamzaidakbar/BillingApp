import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ImagePlus, X } from 'lucide-react';
import { Item, Category } from '../../types';
import { uploadImageToCloudinary } from '../../utils/cloudinary';

const itemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  categoryId: z.string().min(1, 'Category is required'),
  unitPrice: z.coerce.number().min(0, 'Price must be non-negative'),
  taxRate: z.coerce.number().min(0).max(100, 'Tax rate must be 0-100').optional(),
  sku: z.string().max(50).optional(),
  imageUrl: z.union([z.literal(''), z.string().url('Enter a valid image URL')]).optional(),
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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageError, setImageError] = useState('');
  const [imagePreview, setImagePreview] = useState(item?.imageUrl || '');
  const getCategoryId = () => {
    if (!item) return '';
    if (typeof item.categoryId === 'string') return item.categoryId;
    return item.categoryId._id;
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name || '',
      categoryId: getCategoryId(),
      unitPrice: item?.unitPrice || 0,
      taxRate: item?.taxRate || 0,
      sku: item?.sku || '',
      imageUrl: item?.imageUrl || '',
      stockLevel: item?.stockLevel || 0,
      isActive: item?.isActive ?? true,
    },
  });

  const imageUrl = watch('imageUrl');

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(imageUrl || '');
      return;
    }
    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile, imageUrl]);

  const submitForm = async (data: ItemFormData) => {
    setImageError('');
    try {
      const uploadedImageUrl = imageFile
        ? await uploadImageToCloudinary(imageFile, 'item-images')
        : data.imageUrl;
      await onSubmit({ ...data, imageUrl: uploadedImageUrl ?? data.imageUrl });
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Image upload failed');
    }
  };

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
        <form onSubmit={handleSubmit(submitForm)} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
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

          {/* Product image */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Product Image</label>
            {imagePreview && (
              <div className="mb-3 flex items-center gap-3">
                <img src={imagePreview} alt="Product preview" className="w-20 h-20 rounded-lg object-cover border border-slate-700" />
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview('');
                    setValue('imageUrl', '');
                  }}
                  className="text-sm text-red-400 hover:text-red-300"
                >
                  Remove image
                </button>
              </div>
            )}
            <label className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-slate-800 border border-dashed border-slate-600 rounded-xl text-slate-300 hover:border-emerald-500 cursor-pointer transition-colors">
              <ImagePlus className="w-4 h-4" />
              <span>{imageFile ? imageFile.name : 'Choose an image to upload'}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (!file.type.startsWith('image/')) {
                    setImageError('Choose an image file.');
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    setImageError('Image must be 5 MB or smaller.');
                    return;
                  }
                  setImageError('');
                  setImageFile(file);
                }}
              />
            </label>
            <div className="mt-2">
              <input
                {...register('imageUrl')}
                type="url"
                placeholder="Or paste an image URL"
                onChange={(event) => {
                  setImageFile(null);
                  register('imageUrl').onChange(event);
                }}
                className={`w-full px-3 py-2.5 bg-slate-800 border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${errors.imageUrl ? 'border-red-500' : 'border-slate-700'}`}
              />
            </div>
            {errors.imageUrl && <p className="mt-2 text-sm text-red-400">{errors.imageUrl.message}</p>}
            {imageError && <p className="mt-2 text-sm text-red-400">{imageError}</p>}
            <p className="mt-1 text-xs text-slate-500">Images are uploaded to Cloudinary. Maximum file size: 5 MB.</p>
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

