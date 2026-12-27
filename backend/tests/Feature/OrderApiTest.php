<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use App\Services\RedisTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    protected $token;
    protected $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $tokenService = new RedisTokenService();
        $this->token = $tokenService->createToken($this->user->id);
    }

    public function test_can_create_order_and_decrement_stock()
    {
        $product = Product::factory()->create([
            'price' => 50,
            'stock_quantity' => 10,
            'is_active' => true,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 2, 'price' => 50],
                ],
            ]);

        $response->assertStatus(201);
        $this->assertSame(8, $product->fresh()->stock_quantity);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('order_items', 1);
    }

    public function test_can_order_exact_remaining_stock()
    {
        $product = Product::factory()->create([
            'price' => 25,
            'stock_quantity' => 3,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 3, 'price' => 25],
                ],
            ]);

        $response->assertStatus(201);
        $this->assertSame(0, $product->fresh()->stock_quantity);
    }

    public function test_fails_validation_when_stock_is_insufficient()
    {
        $product = Product::factory()->create([
            'price' => 50,
            'stock_quantity' => 2,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 5, 'price' => 50],
                ],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.quantity']);

        $this->assertSame(2, $product->fresh()->stock_quantity);
        $this->assertSame(0, Order::count());
        $this->assertSame(0, OrderItem::count());
    }

    public function test_rolls_back_all_items_when_any_item_has_insufficient_stock()
    {
        $inStockProduct = Product::factory()->create([
            'price' => 20,
            'stock_quantity' => 10,
        ]);
        $lowStockProduct = Product::factory()->create([
            'price' => 40,
            'stock_quantity' => 1,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $inStockProduct->id, 'quantity' => 4, 'price' => 20],
                    ['product_id' => $lowStockProduct->id, 'quantity' => 3, 'price' => 40],
                ],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.1.quantity']);

        $this->assertSame(10, $inStockProduct->fresh()->stock_quantity);
        $this->assertSame(1, $lowStockProduct->fresh()->stock_quantity);
        $this->assertSame(0, Order::count());
        $this->assertSame(0, OrderItem::count());
    }

    public function test_fails_when_duplicate_product_items_exceed_available_stock()
    {
        $product = Product::factory()->create([
            'price' => 30,
            'stock_quantity' => 5,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 3, 'price' => 30],
                    ['product_id' => $product->id, 'quantity' => 3, 'price' => 30],
                ],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.1.quantity']);

        $this->assertSame(5, $product->fresh()->stock_quantity);
        $this->assertSame(0, Order::count());
    }

    public function test_fails_validation_when_ordering_inactive_product()
    {
        $product = Product::factory()->create([
            'price' => 50,
            'stock_quantity' => 10,
            'is_active' => false,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 1, 'price' => 50],
                ],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id']);

        $this->assertSame(10, $product->fresh()->stock_quantity);
        $this->assertSame(0, Order::count());
    }

    public function test_can_order_duplicate_product_items_within_available_stock()
    {
        $product = Product::factory()->create([
            'price' => 30,
            'stock_quantity' => 5,
            'is_active' => true,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 2, 'price' => 30],
                    ['product_id' => $product->id, 'quantity' => 3, 'price' => 30],
                ],
            ]);

        $response->assertStatus(201);
        $this->assertSame(0, $product->fresh()->stock_quantity);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('order_items', 2);
        $this->assertSame('150.00', Order::first()->total_price);
    }

    public function test_collects_validation_errors_across_multiple_invalid_items()
    {
        $inactiveProduct = Product::factory()->create([
            'price' => 20,
            'stock_quantity' => 10,
            'is_active' => false,
        ]);
        $lowStockProduct = Product::factory()->create([
            'price' => 40,
            'stock_quantity' => 1,
            'is_active' => true,
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $inactiveProduct->id, 'quantity' => 1, 'price' => 20],
                    ['product_id' => $lowStockProduct->id, 'quantity' => 3, 'price' => 40],
                ],
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['items.0.product_id', 'items.1.quantity']);

        $this->assertSame(10, $inactiveProduct->fresh()->stock_quantity);
        $this->assertSame(1, $lowStockProduct->fresh()->stock_quantity);
        $this->assertSame(0, Order::count());
        $this->assertSame(0, OrderItem::count());
    }
}
