<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index()
    {
        return auth()->user()->orders()->with('orderItems.product')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.price' => 'required|numeric|min:0',
        ]);

        return DB::transaction(function () use ($validated) {
            $productIds = collect($validated['items'])
                ->pluck('product_id')
                ->unique()
                ->sort()
                ->values();

            $products = Product::whereIn('id', $productIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $remainingStock = $products
                ->mapWithKeys(fn (Product $product) => [$product->id => $product->stock_quantity])
                ->all();

            $errors = [];

            foreach ($validated['items'] as $index => $item) {
                $product = $products->get($item['product_id']);

                if (! $product) {
                    $errors["items.{$index}.product_id"] = ['Selected product does not exist.'];
                    continue;
                }

                if (! $product->is_active) {
                    $errors["items.{$index}.product_id"] = ["Product \"{$product->name}\" is not active."];
                    continue;
                }

                if ($remainingStock[$product->id] < $item['quantity']) {
                    $errors["items.{$index}.quantity"] = [
                        "Insufficient stock for product \"{$product->name}\". Available: {$remainingStock[$product->id]}, requested: {$item['quantity']}.",
                    ];
                    continue;
                }

                $remainingStock[$product->id] -= $item['quantity'];
            }

            if (! empty($errors)) {
                throw ValidationException::withMessages($errors);
            }

            $totalPrice = collect($validated['items'])->sum(fn ($item) => $item['quantity'] * $item['price']);

            $order = Order::create([
                'user_id' => auth()->id(),
                'total_price' => $totalPrice,
                'status' => Order::STATUS_PENDING,
            ]);

            foreach ($validated['items'] as $index => $item) {
                $product = $products->get($item['product_id']);

                $updated = Product::where('id', $product->id)
                    ->where('stock_quantity', '>=', $item['quantity'])
                    ->decrement('stock_quantity', $item['quantity']);

                if ($updated === 0) {
                    throw ValidationException::withMessages([
                        "items.{$index}.quantity" => [
                            "Insufficient stock for product \"{$product->name}\".",
                        ],
                    ]);
                }

                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'price' => $item['price'],
                ]);
            }

            return $order->load('orderItems');
        });
    }

    public function show($id)
    {
        return Order::with('orderItems.product')->findOrFail($id);
    }
}
