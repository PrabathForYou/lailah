<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('viewAny', Order::class);

        if ($request->user()->isAdmin()) {
            return Order::with('orderItems.product')->get();
        }

        return $request->user()->orders()->with('orderItems.product')->get();
    }

    public function store(Request $request)
    {
        $this->authorize('create', Order::class);

        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.price' => 'required|numeric|min:0',
        ]);

        return DB::transaction(function () use ($request, $validated) {
            $items = collect($validated['items']);

            $this->reserveStock($items);

            $order = $request->user()->orders()->create([
                'total_price' => $items->sum(fn (array $item) => $item['quantity'] * $item['price']),
                'status' => Order::STATUS_PENDING,
            ]);

            $order->orderItems()->createMany(
                $items->map(fn (array $item) => [
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'price' => $item['price'],
                ])->all()
            );

            return $order->load('orderItems');
        });
    }

    public function show($id)
    {
        $order = Order::with('orderItems.product')->findOrFail($id);
        $this->authorize('view', $order);

        return $order;
    }

    /**
     * Lock requested products and atomically reserve stock for each order item.
     *
     * @param  Collection<int, array{product_id: int|string, quantity: int|string, price: float|int|string}>  $items
     *
     * @throws ValidationException
     */
    private function reserveStock(Collection $items): void
    {
        Product::lockForOrder($items->pluck('product_id'))->get(['id']);

        $errors = [];

        foreach ($items as $index => $item) {
            $quantity = (int) $item['quantity'];

            $reserved = Product::whereKey($item['product_id'])
                ->availableForOrder($quantity)
                ->decrement('stock_quantity', $quantity);

            if ($reserved > 0) {
                continue;
            }

            $errors = array_merge($errors, $this->stockErrorForItem($index, (int) $item['product_id'], $quantity));
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }
    }

    /**
     * Build the validation error entry explaining why stock could not be reserved.
     *
     * @return array<string, array<int, string>>
     */
    private function stockErrorForItem(int|string $index, int $productId, int $quantity): array
    {
        $product = Product::find($productId);

        if (! $product) {
            return ["items.{$index}.product_id" => ['Selected product does not exist.']];
        }

        if (! $product->is_active) {
            return ["items.{$index}.product_id" => ["Product \"{$product->name}\" is not active."]];
        }

        return [
            "items.{$index}.quantity" => [
                "Insufficient stock for product \"{$product->name}\". Available: {$product->stock_quantity}, requested: {$quantity}.",
            ],
        ];
    }
}
