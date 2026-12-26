<?php

namespace Tests\Feature;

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

    public function test_can_create_order()
    {
        $product = Product::factory()->create(['price' => 50]);
        $response = $this->withHeader('Authorization', 'Bearer ' . $this->token)
            ->postJson('/api/orders', [
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 2, 'price' => 50]
                ]
            ]);
        $response->assertStatus(201);
    }
}
