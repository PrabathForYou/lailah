# Lailah: eCommerce Platform Architecture Proposal

## 1. Goal
Transition Lailah from a prototype to a production-ready eCommerce platform. The immediate focus is on data integrity, order lifecycle management, and organized product categorization.

## 2. Phase 1: Data Model Expansion
To support a robust store, we must expand the current schema.

### New Model: `Category`
- `id` (bigint)
- `name` (string)
- `slug` (string, unique)
- `parent_id` (bigint, nullable) -> allows nested categories
- `timestamps`

### Model Update: `Product`
- Add `category_id` foreign key (if not already handled via migration/logic).
- Add `is_active` (boolean) to allow soft-hiding products from the store.

### Model Update: `Order`
- Ensure `status` enum support (or string validation) for: `pending`, `processing`, `shipped`, `delivered`, `cancelled`.
- Add `shipping_address` (text/json) to store snapshot of address at time of order.

---

## 3. Order Lifecycle Logic
We must enforce atomicity during the checkout process:

1.  **Cart Validation:** Check stock levels against requested quantity for all items.
2.  **Transaction:**
    - `DB::transaction` begins.
    - Create `Order`.
    - Create `OrderItems`.
    - Decrement `Product.stock_quantity`.
    - If any product stock < 0, throw Exception to trigger rollback.
    - `DB::transaction` commits.

## 4. Proposed API Changes (v2)

### Categories
- `GET /api/categories`: List all categories.
- `GET /api/categories/{id}/products`: List products in specific category.

### Orders
- `PATCH /api/orders/{id}`: Admin/Auth updates.
  - Payload: `{ "status": "shipped" }`
  - Logic: Validate transition (e.g., cannot go from "delivered" back to "pending").

### Inventory
- `GET /api/products`: Include `category_id` filter in query params.

---

## 5. Development Timeline
1.  **Week 1 (Backend):** Categories migration + Inventory lock in `OrderController`.
2.  **Week 2 (Frontend):** Product browsing by category + UI for order status.
3.  **Week 3 (Ops):** Admin order dashboard.
