<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Services\RedisTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    protected $token;
    protected $user;
    protected $nonAdminToken;
    protected $nonAdminUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->admin()->create();
        $this->nonAdminUser = User::factory()->create();
        $tokenService = new RedisTokenService();
        $this->token = $tokenService->createToken($this->user->id);
        $this->nonAdminToken = $tokenService->createToken($this->nonAdminUser->id);
    }

    public function test_can_list_products()
    {
        Product::factory()->count(3)->create();
        $response = $this->getJson('/api/products');
        $response->assertStatus(200)->assertJsonCount(3);
    }

    public function test_can_create_product()
    {
        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/products', [
                'name' => 'Test Product',
                'price' => 100,
                'stock_quantity' => 10,
            ]);
        $response->assertStatus(201)
            ->assertJsonFragment(['is_active' => true]);
    }

    public function test_can_create_and_update_product_with_category_and_is_active()
    {
        $category = Category::factory()->create();

        $createResponse = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/products', [
                'name' => 'Categorized Product',
                'price' => 75.50,
                'stock_quantity' => 5,
                'category_id' => $category->id,
                'is_active' => false,
            ]);

        $createResponse->assertStatus(201)
            ->assertJsonFragment([
                'category_id' => $category->id,
                'is_active' => false,
            ]);

        $productId = $createResponse->json('id');

        $updateResponse = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->putJson("/api/products/{$productId}", [
                'is_active' => true,
            ]);

        $updateResponse->assertStatus(200)
            ->assertJsonFragment(['is_active' => true]);

        $this->assertTrue(Product::find($productId)->is_active);
    }

    public function test_rejects_nonexistent_category_when_creating_product()
    {
        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/products', [
                'name' => 'Invalid Category Product',
                'price' => 25,
                'stock_quantity' => 5,
                'category_id' => 999999,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['category_id']);
    }

    public function test_admin_can_delete_product()
    {
        $product = Product::factory()->create();

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->deleteJson("/api/products/{$product->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
    }

    public function test_non_admin_cannot_create_update_or_delete_products()
    {
        $product = Product::factory()->create();

        $this->assertFalse($this->nonAdminUser->is_admin);

        $this->withHeader('Authorization', 'Bearer ' . $this->nonAdminToken)
            ->postJson('/api/products', [
                'name' => 'Unauthorized Product',
                'price' => 50,
                'stock_quantity' => 5,
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->nonAdminToken)
            ->putJson("/api/products/{$product->id}", [
                'name' => 'Updated Name',
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->nonAdminToken)
            ->deleteJson("/api/products/{$product->id}")
            ->assertStatus(403);

        $this->assertDatabaseHas('products', ['id' => $product->id]);
    }

    public function test_active_scope_filters_inactive_products()
    {
        Product::factory()->count(2)->create(['is_active' => true]);
        Product::factory()->create(['is_active' => false]);

        $this->assertCount(2, Product::active()->get());
    }

    public function test_in_stock_scope_filters_products_by_minimum_quantity()
    {
        Product::factory()->create(['stock_quantity' => 0]);
        Product::factory()->create(['stock_quantity' => 2]);
        Product::factory()->create(['stock_quantity' => 5]);

        $this->assertCount(2, Product::inStock()->get());
        $this->assertCount(1, Product::inStock(3)->get());
        $this->assertCount(1, Product::inStock(5)->get());
        $this->assertCount(0, Product::inStock(6)->get());
    }

    public function test_available_for_order_scope_requires_active_and_sufficient_stock()
    {
        $available = Product::factory()->create(['is_active' => true, 'stock_quantity' => 5]);
        Product::factory()->create(['is_active' => false, 'stock_quantity' => 5]);
        Product::factory()->create(['is_active' => true, 'stock_quantity' => 2]);

        $results = Product::availableForOrder(3)->get();

        $this->assertCount(1, $results);
        $this->assertTrue($results->first()->is($available));
    }
}
