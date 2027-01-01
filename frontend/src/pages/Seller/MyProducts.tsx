import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthenticationContext";
import { Header } from "../../components/Header";
import { ProductForm } from "../../components/ProductForm";
import { productService } from "../../services/productService";
import type { Product, ProductPayload } from "../../interfaces/Product";

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string | string[]>;
}

const extractApiError = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    const data = err.response?.data;
    const message = data?.message;
    const errors = data?.errors;
    let firstFieldError: string | undefined;

    if (errors && typeof errors === "object") {
      const firstValue = Object.values(errors)[0];
      if (Array.isArray(firstValue) && firstValue.length > 0) {
        firstFieldError = String(firstValue[0]);
      } else if (typeof firstValue === "string" && firstValue.length > 0) {
        firstFieldError = firstValue;
      }
    }

    if (message && firstFieldError && firstFieldError !== message) {
      return `${message}: ${firstFieldError}`;
    }
    if (firstFieldError) return firstFieldError;
    if (message) return message;
    if (err.message) return err.message;
  } else if (err instanceof Error) {
    return err.message;
  }

  return fallback;
};

const formatCurrency = (amount: number | string) => {
  const numeric = Number(amount);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "0.00";
};

const MyProducts = () => {
  const { isAuthenticated, user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [adminScope, setAdminScope] = useState<"all" | "owned">("all");

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation state
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = role === "admin";
  const isAuthorized = role === "seller" || role === "admin";

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login", { replace: true });
    } else if (!authLoading && isAuthenticated && !isAuthorized) {
      navigate("/dashboard", { replace: true });
    }
  }, [authLoading, isAuthenticated, isAuthorized, navigate]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !isAuthorized) {
      return;
    }

    let cancelled = false;

    productService
      .getProducts()
      .then((data) => {
        if (!cancelled) {
          setProducts(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            extractApiError(
              err,
              "Unable to load your products right now. Please try again."
            )
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, isAuthorized, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  // Close modals on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isFormOpen && !formSubmitting) {
        setIsFormOpen(false);
        setEditingProduct(null);
        setFormError(null);
      } else if (productToDelete && !deleting) {
        setProductToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFormOpen, formSubmitting, productToDelete, deleting]);

  const ownedProducts = useMemo(() => {
    if (!user) return [];
    return products.filter(
      (product) =>
        product.user_id != null && Number(product.user_id) === Number(user.id)
    );
  }, [products, user]);

  const scopedProducts = useMemo(() => {
    if (isAdmin && adminScope === "all") {
      return products;
    }
    return ownedProducts;
  }, [isAdmin, adminScope, products, ownedProducts]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return scopedProducts.filter((product) => {
      if (statusFilter === "active" && product.is_active === false) {
        return false;
      }
      if (statusFilter === "inactive" && product.is_active !== false) {
        return false;
      }
      if (!query) return true;
      const nameMatch = product.name.toLowerCase().includes(query);
      const descMatch = (product.description ?? "")
        .toLowerCase()
        .includes(query);
      return nameMatch || descMatch;
    });
  }, [scopedProducts, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = scopedProducts.length;
    const active = scopedProducts.filter((p) => p.is_active !== false).length;
    const lowOrOutOfStock = scopedProducts.filter(
      (p) => p.stock_quantity <= 5
    ).length;
    const inventoryValue = scopedProducts.reduce(
      (sum, p) => sum + Number(p.price) * p.stock_quantity,
      0
    );
    return { total, active, lowOrOutOfStock, inventoryValue };
  }, [scopedProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (formSubmitting) return;
    setIsFormOpen(false);
    setEditingProduct(null);
    setFormError(null);
  };

  const handleFormSubmit = async (payload: ProductPayload) => {
    setFormSubmitting(true);
    setFormError(null);

    try {
      if (editingProduct) {
        const updated = await productService.updateProduct(
          editingProduct.id,
          payload
        );
        setProducts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        toast.success("Product updated successfully");
      } else {
        const created = await productService.createProduct(payload);
        setProducts((prev) => [created, ...prev]);
        toast.success("Product created successfully");
      }

      setIsFormOpen(false);
      setEditingProduct(null);
    } catch (err: unknown) {
      const message = extractApiError(
        err,
        editingProduct
          ? "Failed to update product."
          : "Failed to create product."
      );
      setFormError(message);
      toast.error(message);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);

    try {
      await productService.deleteProduct(productToDelete.id);
      setProducts((prev) =>
        prev.filter((item) => item.id !== productToDelete.id)
      );
      toast.success(`"${productToDelete.name}" deleted successfully`);
      setProductToDelete(null);
    } catch (err: unknown) {
      const message = extractApiError(err, "Failed to delete product.");
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#242424] text-gray-100">
        <Header />
        <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-12">
          <div className="flex items-center gap-3 text-sm text-gray-400">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-purple-500/30 border-t-purple-500" />
            <span>Loading your shop...</span>
          </div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated || !isAuthorized) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#242424] text-gray-100">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Page Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                My Shop
              </h1>
              <span className="inline-flex items-center rounded-full border border-purple-500/30 bg-purple-600/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-purple-300">
                {role}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-400">
              Manage your product catalog, pricing, inventory levels, and listing status.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-purple-500 active:bg-purple-700"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            <span>Add Product</span>
          </button>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              {isAdmin && adminScope === "all" ? "Total Catalog" : "Owned Products"}
            </p>
            <p className="mt-2 text-2xl font-bold text-white tabular-nums">
              {loading ? "—" : stats.total}
            </p>
          </div>

          <div className="rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Active Listings
            </p>
            <p className="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">
              {loading ? "—" : stats.active}
            </p>
          </div>

          <div className="rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Low / Out of Stock
            </p>
            <p className="mt-2 text-2xl font-bold text-amber-400 tabular-nums">
              {loading ? "—" : stats.lowOrOutOfStock}
            </p>
          </div>

          <div className="rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Inventory Value
            </p>
            <p className="mt-2 text-2xl font-bold text-white tabular-nums">
              {loading ? "—" : `$${formatCurrency(stats.inventoryValue)}`}
            </p>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <div
                role="group"
                aria-label="Product ownership scope"
                className="inline-flex rounded-lg border border-[#3d3a3d] bg-[#242424] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setAdminScope("all")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    adminScope === "all"
                      ? "bg-purple-600 text-white"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  All Products ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAdminScope("owned")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    adminScope === "owned"
                      ? "bg-purple-600 text-white"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  My Products ({ownedProducts.length})
                </button>
              </div>
            )}

            <div
              role="group"
              aria-label="Listing status filter"
              className="inline-flex rounded-lg border border-[#3d3a3d] bg-[#242424] p-0.5"
            >
              {(["all", "active", "inactive"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    statusFilter === status
                      ? "bg-[#3d3a3d] text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.75}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              aria-label="Search shop products"
              className="w-full rounded-lg border border-[#3d3a3d] bg-[#242424] py-2 pl-9 pr-3 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
            />
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="overflow-hidden rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] shadow-md">
            <div className="divide-y divide-[#3d3a3d] animate-pulse">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="space-y-2">
                    <div className="h-4 w-48 rounded bg-[#3d3a3d]" />
                    <div className="h-3 w-72 rounded bg-[#363236]" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-6 w-16 rounded bg-[#3d3a3d]" />
                    <div className="h-8 w-20 rounded-lg bg-[#3d3a3d]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-xl border border-red-500/30 bg-[#2d2a2d] px-6 py-12 text-center shadow-md"
          >
            <h2 className="text-base font-semibold text-white">
              Could not load products
            </h2>
            <p className="mt-1 max-w-md text-sm text-gray-400">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-500"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] px-6 py-14 text-center shadow-md">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#3d3a3d] bg-[#242424] text-purple-400">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
                />
              </svg>
            </div>
            <h2 className="text-base font-semibold text-white">
              {searchQuery.trim() || statusFilter !== "all"
                ? "No products match your filters"
                : "No products in your shop yet"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-gray-400">
              {searchQuery.trim() || statusFilter !== "all"
                ? "Try clearing your search or status filter."
                : "Add your first product to start selling on the Lailah storefront."}
            </p>
            <div className="mt-5 flex items-center gap-3">
              {(searchQuery.trim() || statusFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                  className="rounded-lg border border-[#3d3a3d] bg-[#242424] px-4 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-[#3d3a3d] hover:text-white"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={openCreateModal}
                className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-500"
              >
                Add Product
              </button>
            </div>
          </div>
        )}

        {/* Products Table */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] shadow-md">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#3d3a3d] text-left text-sm">
                <thead className="bg-[#262326] text-xs font-semibold uppercase tracking-wider text-gray-400">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">
                      Product
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Category
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Price
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Stock
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3d3a3d]">
                  {filteredProducts.map((product) => {
                    const active = product.is_active !== false;
                    const outOfStock = product.stock_quantity === 0;
                    const lowStock =
                      product.stock_quantity > 0 && product.stock_quantity <= 5;
                    const isOwnedByCurrentUser =
                      user != null &&
                      product.user_id != null &&
                      Number(product.user_id) === Number(user.id);

                    return (
                      <tr
                        key={product.id}
                        className="transition-colors hover:bg-[#343034]"
                      >
                        <td className="px-5 py-4">
                          <div className="max-w-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-white">
                                {product.name}
                              </span>
                              {isAdmin &&
                                adminScope === "all" &&
                                isOwnedByCurrentUser && (
                                  <span className="rounded bg-purple-600/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                                    Yours
                                  </span>
                                )}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">
                              {product.description?.trim() || "No description"}
                            </p>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-gray-300">
                          {product.category_id != null ? (
                            <span className="inline-flex items-center rounded-md border border-[#3d3a3d] bg-[#242424] px-2 py-0.5 text-xs font-medium text-gray-300 tabular-nums">
                              #{product.category_id}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500">—</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-white tabular-nums">
                          ${formatCurrency(product.price)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                              outOfStock
                                ? "border-red-500/30 bg-red-500/10 text-red-300"
                                : lowStock
                                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            }`}
                          >
                            <span>{product.stock_quantity}</span>
                            <span className="text-[11px] opacity-80">
                              {outOfStock
                                ? "Out"
                                : lowStock
                                  ? "Low"
                                  : "In stock"}
                            </span>
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              active
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                : "border-gray-600/40 bg-gray-600/20 text-gray-400"
                            }`}
                          >
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#3d3a3d] bg-[#242424] px-3 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-purple-500/50 hover:bg-purple-600/15 hover:text-purple-200"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(product)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-500/50 hover:bg-red-500/20 hover:text-red-200"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Add / Edit Product Modal */}
      {isFormOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeFormModal();
            }
          }}
        >
          <div className="w-full max-w-lg rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#3d3a3d] px-6 py-4">
              <div>
                <h2
                  id="product-modal-title"
                  className="text-lg font-semibold text-white"
                >
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-400">
                  {editingProduct
                    ? `Update details for "${editingProduct.name}".`
                    : "Fill in the details below to list a new product."}
                </p>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                disabled={formSubmitting}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-[#3d3a3d] hover:text-white disabled:opacity-50"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <ProductForm
                key={editingProduct ? `edit-${editingProduct.id}` : "create"}
                initialValues={editingProduct}
                onSubmit={handleFormSubmit}
                onCancel={closeFormModal}
                isSubmitting={formSubmitting}
                errorMessage={formError}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setProductToDelete(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] p-6 shadow-2xl">
            <h2
              id="delete-modal-title"
              className="text-lg font-semibold text-white"
            >
              Delete Product
            </h2>
            <p className="mt-2 text-sm text-gray-300">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-white">
                {productToDelete.name}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setProductToDelete(null)}
                className="rounded-lg border border-[#3d3a3d] bg-[#242424] px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-[#3d3a3d] hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500 disabled:opacity-50"
              >
                {deleting && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                )}
                <span>{deleting ? "Deleting..." : "Delete Product"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyProducts;
