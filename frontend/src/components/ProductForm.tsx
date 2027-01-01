import { useState } from "react";
import type { FormEvent } from "react";
import type { Product, ProductPayload } from "../interfaces/Product";

export interface ProductFormProps {
  initialValues?: Partial<Product> | null;
  onSubmit: (payload: ProductPayload) => Promise<void> | void;
  onCancel?: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
  errorMessage?: string | null;
}

interface FieldErrors {
  name?: string;
  price?: string;
  stock_quantity?: string;
  category_id?: string;
}

export const ProductForm = ({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  isSubmitting = false,
  errorMessage = null,
}: ProductFormProps) => {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  );
  const [price, setPrice] = useState(
    initialValues?.price != null ? String(initialValues.price) : ""
  );
  const [stockQuantity, setStockQuantity] = useState(
    initialValues?.stock_quantity != null
      ? String(initialValues.stock_quantity)
      : ""
  );
  const [categoryId, setCategoryId] = useState(
    initialValues?.category_id != null ? String(initialValues.category_id) : ""
  );
  const [isActive, setIsActive] = useState<boolean>(
    initialValues?.is_active ?? true
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const isEditing = Boolean(initialValues?.id);
  const resolvedSubmitLabel =
    submitLabel ?? (isEditing ? "Save Changes" : "Create Product");

  const validate = (): ProductPayload | null => {
    const errors: FieldErrors = {};

    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name = "Product name is required.";
    } else if (trimmedName.length > 255) {
      errors.name = "Product name must be 255 characters or fewer.";
    }

    const parsedPrice = Number(price);
    if (price.trim() === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.price = "Price must be a valid non-negative number.";
    }

    const parsedStock = Number(stockQuantity);
    if (
      stockQuantity.trim() === "" ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      errors.stock_quantity = "Stock quantity must be a whole number of 0 or more.";
    }

    let parsedCategoryId: number | null = null;
    if (categoryId.trim() !== "") {
      const numericCategory = Number(categoryId);
      if (!Number.isInteger(numericCategory) || numericCategory < 1) {
        errors.category_id = "Category ID must be a positive whole number.";
      } else {
        parsedCategoryId = numericCategory;
      }
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return null;
    }

    return {
      name: trimmedName,
      description: description.trim() ? description.trim() : null,
      price: Number(parsedPrice.toFixed(2)),
      stock_quantity: parsedStock,
      category_id: parsedCategoryId,
      is_active: isActive,
    };
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = validate();
    if (!payload) return;
    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {errorMessage}
        </div>
      )}

      {/* Product Name */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="product-name"
          className="text-sm font-medium text-gray-300"
        >
          Product Name<span className="text-purple-400">*</span>
        </label>
        <input
          id="product-name"
          type="text"
          maxLength={255}
          required
          placeholder="e.g. Wireless Noise-Canceling Headphones"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
          className="w-full rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
        />
        {fieldErrors.name && (
          <p className="text-xs text-red-400">{fieldErrors.name}</p>
        )}
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="product-description"
          className="text-sm font-medium text-gray-300"
        >
          Description <span className="text-gray-500">(optional)</span>
        </label>
        <textarea
          id="product-description"
          rows={3}
          placeholder="Describe product features, specs, or details..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full resize-y rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
        />
      </div>

      {/* Price & Stock */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="product-price"
            className="text-sm font-medium text-gray-300"
          >
            Price ($)<span className="text-purple-400">*</span>
          </label>
          <input
            id="product-price"
            type="number"
            min="0"
            step="0.01"
            required
            placeholder="0.00"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              if (fieldErrors.price) {
                setFieldErrors((prev) => ({ ...prev, price: undefined }));
              }
            }}
            className="w-full rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500 tabular-nums"
          />
          {fieldErrors.price && (
            <p className="text-xs text-red-400">{fieldErrors.price}</p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="product-stock"
            className="text-sm font-medium text-gray-300"
          >
            Stock Quantity<span className="text-purple-400">*</span>
          </label>
          <input
            id="product-stock"
            type="number"
            min="0"
            step="1"
            required
            placeholder="0"
            value={stockQuantity}
            onChange={(e) => {
              setStockQuantity(e.target.value);
              if (fieldErrors.stock_quantity) {
                setFieldErrors((prev) => ({
                  ...prev,
                  stock_quantity: undefined,
                }));
              }
            }}
            className="w-full rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500 tabular-nums"
          />
          {fieldErrors.stock_quantity && (
            <p className="text-xs text-red-400">{fieldErrors.stock_quantity}</p>
          )}
        </div>
      </div>

      {/* Category ID & Active Status */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="product-category"
            className="text-sm font-medium text-gray-300"
          >
            Category ID <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="product-category"
            type="number"
            min="1"
            step="1"
            placeholder="Leave blank if none"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              if (fieldErrors.category_id) {
                setFieldErrors((prev) => ({ ...prev, category_id: undefined }));
              }
            }}
            className="w-full rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500 tabular-nums"
          />
          {fieldErrors.category_id && (
            <p className="text-xs text-red-400">{fieldErrors.category_id}</p>
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#3d3a3d] bg-[#242424] px-3.5 py-2.5">
          <div>
            <span className="block text-sm font-medium text-gray-200">
              Active Listing
            </span>
            <span className="block text-xs text-gray-400">
              Visible for customer orders
            </span>
          </div>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-gray-600 bg-[#2d2a2d] accent-purple-600 focus:ring-purple-500"
          />
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-[#3d3a3d] pt-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-lg border border-[#3d3a3d] bg-[#242424] px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-[#3d3a3d] hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          )}
          <span>{isSubmitting ? "Saving..." : resolvedSubmitLabel}</span>
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
