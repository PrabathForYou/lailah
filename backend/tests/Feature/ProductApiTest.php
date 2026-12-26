<?php

namespace Tests\Feature;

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

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $tokenService = new RedisTokenService();
        $this->token = $tokenService->createToken($this->user->id);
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
        $response->assertStatus(201);
    }
}
