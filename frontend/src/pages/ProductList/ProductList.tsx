import { useEffect, useMemo, useState } from "react";
import { productService } from "../../services/productService";
import type { Product } from "../../interfaces/Product";
import { useCart } from "../../context/CartContext";

const PLACEHOLDER_PALETTES = [
  { from: "#2e1f3d", to: "#1b1822", accent: "#a855f7" },
  { from: "#26233d", to: "#181824", accent: "#818cf8" },
  { from: "#362038", to: "#1d181f", accent: "#c084fc" },
  { from: "#232a3b", to: "#181b24", accent: "#60a5fa" },
  { from: "#2f2233", to: "#1a171c", accent: "#e879f9" },
  { from: "#1f2e33", to: "#161d20", accent: "#2dd4bf" },
];

const escapeSvgText = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getProductInitials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "PR";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const getProductPlaceholderImage = (product: Product): string => {
  const palette =
    PLACEHOLDER_PALETTES[Math.abs(product.id) % PLACEHOLDER_PALETTES.length];
  const initials = escapeSvgText(getProductInitials(product.name));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${palette.from}"/>
        <stop offset="100%" stop-color="${palette.to}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="42%" r="55%">
        <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0"/>
      </radialGradient>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#ffffff" stroke-opacity="0.04" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="640" height="480" fill="url(#bg)"/>
    <rect width="640" height="480" fill="url(#grid)"/>
    <rect width="640" height="480" fill="url(#glow)"/>
    <g transform="translate(320 210)">
      <circle r="68" fill="#1e1b22" fill-opacity="0.65" stroke="${palette.accent}" stroke-opacity="0.35" stroke-width="1.5"/>
      <path d="M-28 -14 L0 -28 L28 -14 L28 16 L0 30 L-28 16 Z" fill="none" stroke="${palette.accent}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-28 -14 L0 0 L28 -14 M0 0 L0 30" fill="none" stroke="${palette.accent}" stroke-opacity="0.85" stroke-width="2.5" stroke-linejoin="round"/>
    </g>
    <text x="320" y="328" text-anchor="middle" fill="#e5e7eb" fill-opacity="0.82" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="600" letter-spacing="4">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

const formatPrice = (price: number | string) => {
  const numeric = Number(price);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "0.00";
};

const ProductSkeletonCard = () => (
  <div className="flex flex-col overflow-hidden rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] shadow-md animate-pulse">
    <div className="aspect-[4/3] w-full bg-[#363236]" />
    <div className="flex flex-1 flex-col p-5">
      <div className="h-5 w-3/4 rounded bg-[#3d3a3d]" />
      <div className="mt-3 space-y-2">
        <div className="h-3.5 w-full rounded bg-[#363236]" />
        <div className="h-3.5 w-5/6 rounded bg-[#363236]" />
      </div>
      <div className="mt-6 flex items-center justify-between border-t border-[#3d3a3d] pt-4">
        <div className="h-6 w-20 rounded bg-[#3d3a3d]" />
        <div className="h-9 w-28 rounded-lg bg-[#3d3a3d]" />
      </div>
    </div>
  </div>
);

export const ProductList = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const { items, addToCart } = useCart();

  useEffect(() => {
    let cancelled = false;

    productService
      .getProducts()
      .then((data) => {
        if (!cancelled) {
          setProducts(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Unable to load products right now. Please try again.");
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
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  const cartQuantities = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of items) {
      map.set(item.id, item.quantity);
    }
    return map;
  }, [items]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) => {
      const nameMatch = product.name.toLowerCase().includes(query);
      const descMatch = (product.description ?? "")
        .toLowerCase()
        .includes(query);
      return nameMatch || descMatch;
    });
  }, [products, searchQuery]);

  return (
    <div id="products" className="scroll-mt-24">
      {/* Section Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Products
            </h1>
            {!loading && !error && (
              <span className="inline-flex items-center rounded-full border border-[#3d3a3d] bg-[#2d2a2d] px-2.5 py-0.5 text-xs font-medium text-gray-300 tabular-nums">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "item" : "items"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-400">
            Explore our catalog and add items directly to your cart.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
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
            aria-label="Search products"
            className="w-full rounded-lg border border-[#3d3a3d] bg-[#2d2a2d] py-2 pl-9 pr-3 text-sm text-white placeholder-gray-500 outline-none transition-colors focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* Loading Skeleton Grid */}
      {loading && (
        <div
          aria-busy="true"
          aria-label="Loading products"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <ProductSkeletonCard key={index} />
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-xl border border-red-500/30 bg-[#2d2a2d] px-6 py-12 text-center shadow-md"
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.75}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
          <h2 className="text-base font-semibold text-white">
            Could not fetch products
          </h2>
          <p className="mt-1 max-w-sm text-sm text-gray-400">{error}</p>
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
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#3d3a3d] bg-[#242424] text-gray-400">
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
            {searchQuery.trim()
              ? "No matching products found"
              : "No products available"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-gray-400">
            {searchQuery.trim()
              ? "Try adjusting your search keywords to find what you're looking for."
              : "Check back later as new products are added to the catalog."}
          </p>
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-4 rounded-lg border border-[#3d3a3d] bg-[#242424] px-4 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-[#3d3a3d] hover:text-white"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {/* Product Cards Grid */}
      {!loading && !error && filteredProducts.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((product) => {
            const placeholderSrc = getProductPlaceholderImage(product);
            const imageSrc = product.image_url || placeholderSrc;
            const inStock = product.stock_quantity > 0;
            const lowStock =
              product.stock_quantity > 0 && product.stock_quantity <= 5;
            const quantityInCart = cartQuantities.get(product.id) ?? 0;

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-500/50 hover:shadow-xl hover:shadow-black/30"
              >
                {/* Product Image / Placeholder */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1e1b22]">
                  <img
                    src={imageSrc}
                    alt={product.name}
                    loading="lazy"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== placeholderSrc) {
                        img.src = placeholderSrc;
                      }
                    }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />

                  {/* Top Badges */}
                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    {product.category_id != null ? (
                      <span className="inline-flex items-center rounded-md border border-white/10 bg-[#1e1b22]/80 px-2 py-0.5 text-[11px] font-medium text-gray-300 backdrop-blur-sm">
                        Category #{product.category_id}
                      </span>
                    ) : (
                      <span />
                    )}

                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
                        !inStock
                          ? "border-red-500/30 bg-red-950/75 text-red-300"
                          : lowStock
                            ? "border-amber-500/30 bg-amber-950/75 text-amber-300"
                            : "border-emerald-500/30 bg-emerald-950/75 text-emerald-300"
                      }`}
                    >
                      {!inStock
                        ? "Out of stock"
                        : lowStock
                          ? `Only ${product.stock_quantity} left`
                          : "In stock"}
                    </span>
                  </div>
                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="line-clamp-1 text-lg font-semibold leading-snug tracking-tight text-white transition-colors group-hover:text-purple-300">
                    {product.name}
                  </h2>

                  <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-400">
                    {product.description?.trim() ||
                      "Premium catalog item ready for fast fulfillment."}
                  </p>

                  {/* Card Footer */}
                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#3d3a3d] pt-4">
                    <div>
                      <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-500">
                        Price
                      </span>
                      <p className="text-xl font-bold leading-tight tracking-tight text-white tabular-nums">
                        ${formatPrice(product.price)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!inStock}
                      onClick={() => addToCart(product)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-purple-500 active:bg-purple-700 disabled:cursor-not-allowed disabled:bg-[#3d3a3d] disabled:text-gray-500"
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
                      <span>
                        {quantityInCart > 0
                          ? `Add (${quantityInCart})`
                          : "Add to Cart"}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
