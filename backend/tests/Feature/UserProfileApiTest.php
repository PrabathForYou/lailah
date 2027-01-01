<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\RedisTokenService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserProfileApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_profile()
    {
        $response = $this->getJson('/api/user/profile');

        $response->assertStatus(401);
    }

    public function test_authenticated_customer_can_fetch_profile_with_role()
    {
        $customer = User::factory()->customer()->create();
        $token = (new RedisTokenService())->createToken($customer->id);

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/user/profile');

        $response->assertStatus(200)
            ->assertJsonFragment([
                'id' => $customer->id,
                'email' => $customer->email,
                'role' => User::ROLE_CUSTOMER,
                'is_admin' => false,
            ])
            ->assertJsonMissing(['password' => $customer->password]);
    }

    public function test_authenticated_seller_can_fetch_profile_with_role()
    {
        $seller = User::factory()->seller()->create();
        $token = (new RedisTokenService())->createToken($seller->id);

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/user/profile');

        $response->assertStatus(200)
            ->assertJsonFragment([
                'id' => $seller->id,
                'email' => $seller->email,
                'role' => User::ROLE_SELLER,
                'is_admin' => false,
            ]);
    }

    public function test_authenticated_admin_can_fetch_profile_with_role()
    {
        $admin = User::factory()->admin()->create();
        $token = (new RedisTokenService())->createToken($admin->id);

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/user/profile');

        $response->assertStatus(200)
            ->assertJsonFragment([
                'id' => $admin->id,
                'email' => $admin->email,
                'role' => User::ROLE_ADMIN,
                'is_admin' => true,
            ]);
    }
}
