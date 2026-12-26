import { useCart } from "../../context/CartContext";

const formatCurrency = (amount: number | string) => {
  const numeric = Number(amount);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "0.00";
};

export const Cart = () => {
  const {
    items,
    totalItems,
    totalPrice,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  return (
    <section
      id="cart"
      aria-label="Shopping cart"
      className="scroll-mt-24 overflow-hidden rounded-xl border border-[#3d3a3d] bg-[#2d2a2d] shadow-lg"
    >
      {/* Cart Header */}
      <div className="flex items-center justify-between border-b border-[#3d3a3d] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600/15 text-purple-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.75}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold leading-tight text-white">
              Your Cart
            </h2>
            <p className="text-xs text-gray-400">
              {totalItems === 0
                ? "No items added yet"
                : `${totalItems} ${totalItems === 1 ? "item" : "items"} selected`}
            </p>
          </div>
        </div>

        <span className="inline-flex min-w-7 items-center justify-center rounded-full border border-purple-500/30 bg-purple-600/20 px-2.5 py-0.5 text-xs font-semibold text-purple-300 tabular-nums">
          {totalItems}
        </span>
      </div>

      {/* Cart Body */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#3d3a3d] bg-[#242424] text-gray-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-gray-200">
            Your cart is empty
          </p>
          <p className="mt-1 text-xs leading-relaxed text-gray-400">
            Add products from the catalog to review your order summary here.
          </p>
        </div>
      ) : (
        <>
          <ul className="max-h-[420px] divide-y divide-[#3d3a3d] overflow-y-auto px-5">
            {items.map((item) => {
              const lineTotal = Number(item.price) * item.quantity;

              return (
                <li key={item.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400 tabular-nums">
                        ${formatCurrency(item.price)} each
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="rounded-md p-1 text-gray-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 18 18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    {/* Quantity Stepper */}
                    <div className="inline-flex items-center rounded-lg border border-[#3d3a3d] bg-[#242424]">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-l-lg text-sm font-medium text-gray-300 transition-colors hover:bg-[#3d3a3d] hover:text-white"
                      >
                        −
                      </button>
                      <span className="min-w-8 px-2 text-center text-xs font-semibold text-white tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        aria-label={`Increase quantity of ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-r-lg text-sm font-medium text-gray-300 transition-colors hover:bg-[#3d3a3d] hover:text-white"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-white tabular-nums">
                      ${formatCurrency(lineTotal)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Order Summary Footer */}
          <div className="space-y-4 border-t border-[#3d3a3d] bg-[#262326] p-5">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-gray-400">
                <span>
                  Subtotal ({totalItems}{" "}
                  {totalItems === 1 ? "item" : "items"})
                </span>
                <span className="font-medium text-gray-200 tabular-nums">
                  ${formatCurrency(totalPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#3d3a3d] pt-2.5">
                <span className="text-sm font-semibold text-white">Total</span>
                <span className="text-lg font-bold tracking-tight text-white tabular-nums">
                  ${formatCurrency(totalPrice)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={clearCart}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400 transition-colors hover:border-red-500/50 hover:bg-red-500/20 hover:text-red-300"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                />
              </svg>
              <span>Clear Cart</span>
            </button>
          </div>
        </>
      )}
    </section>
  );
};
