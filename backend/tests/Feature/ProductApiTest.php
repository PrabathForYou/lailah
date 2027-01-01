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
    protected $customerToken;
    protected $customerUser;
    protected $sellerToken;
    protected $sellerUser;
    protected $otherSellerToken;
    protected $otherSellerUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->admin()->create();
        $this->customerUser = User::factory()->customer()->create();
        $this->sellerUser = User::factory()->seller()->create();
        $this->otherSellerUser = User::factory()->seller()->create();

        $tokenService = new RedisTokenService();
        $this->token = $tokenService->createToken($this->user->id);
        $this->customerToken = $tokenService->createToken($this->customerUser->id);
        $this->sellerToken = $tokenService->createToken($this->sellerUser->id);
        $this->otherSellerToken = $tokenService->createToken($this->otherSellerUser->id);
    }

    public function test_can_list_products()
    {
        Product::factory()->count(3)->create();
        $response = $this->getJson('/api/products');
        $response->assertStatus(200)->assertJsonCount(3);
    }

    public function test_can_show_product()
    {
        $product = Product::factory()->create();
        $response = $this->getJson("/api/products/{$product->id}");
        $response->assertStatus(200)
            ->assertJsonFragment(['id' => $product->id]);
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
            ->assertJsonFragment([
                'is_active' => true,
                'user_id' => $this->user->id,
            ]);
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

    public function test_admin_can_update_and_delete_any_product()
    {
        $product = Product::factory()->create(['user_id' => $this->sellerUser->id]);

        $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->putJson("/api/products/{$product->id}", [
                'name' => 'Admin Updated Name',
            ])
            ->assertStatus(200)
            ->assertJsonFragment(['name' => 'Admin Updated Name']);

        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->deleteJson("/api/products/{$product->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
    }

    public function test_customer_cannot_create_update_or_delete_products()
    {
        $product = Product::factory()->create(['user_id' => $this->sellerUser->id]);

        $this->assertSame(User::ROLE_CUSTOMER, $this->customerUser->role);

        $this->withHeader('Authorization', 'Bearer ' . $this->customerToken)
            ->postJson('/api/products', [
                'name' => 'Unauthorized Product',
                'price' => 50,
                'stock_quantity' => 5,
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->customerToken)
            ->putJson("/api/products/{$product->id}", [
                'name' => 'Updated Name',
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->customerToken)
            ->deleteJson("/api/products/{$product->id}")
            ->assertStatus(403);

        $this->assertDatabaseHas('products', ['id' => $product->id]);
    }

    public function test_seller_can_create_update_and_delete_own_product()
    {
        $createResponse = $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->postJson('/api/products', [
                'name' => 'Seller Product',
                'price' => 45.00,
                'stock_quantity' => 12,
                'user_id' => $this->otherSellerUser->id,
            ]);

        $createResponse->assertStatus(201)
            ->assertJsonFragment([
                'name' => 'Seller Product',
                'user_id' => $this->sellerUser->id,
            ]);

        $productId = $createResponse->json('id');

        $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->putJson("/api/products/{$productId}", [
                'name' => 'Seller Updated Product',
            ])
            ->assertStatus(200)
            ->assertJsonFragment(['name' => 'Seller Updated Product']);

        $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->deleteJson("/api/products/{$productId}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('products', ['id' => $productId]);
    }

    public function test_seller_cannot_update_or_delete_another_sellers_or_unowned_product()
    {
        $otherProduct = Product::factory()->create(['user_id' => $this->otherSellerUser->id]);
        $unownedProduct = Product::factory()->create(['user_id' => null]);

        $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->putJson("/api/products/{$otherProduct->id}", [
                'name' => 'Hijacked Name',
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->deleteJson("/api/products/{$otherProduct->id}")
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->putJson("/api/products/{$unownedProduct->id}", [
                'name' => 'Hijacked Unowned Name',
            ])
            ->assertStatus(403);

        $this->withHeader('Authorization', 'Bearer ' . $this->sellerToken)
            ->deleteJson("/api/products/{$unownedProduct->id}")
            ->assertStatus(403);

        $this->assertDatabaseHas('products', ['id' => $otherProduct->id]);
        $this->assertDatabaseHas('products', ['id' => $unownedProduct->id]);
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
