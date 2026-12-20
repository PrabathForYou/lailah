<?php

namespace Tests\Unit;

use Tests\TestCase;
use App\Services\RedisTokenService;
use Illuminate\Support\Facades\Redis;

class RedisTokenServiceTest extends TestCase
{
    protected $redisTokenService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->redisTokenService = new RedisTokenService();
        Redis::flushall();
    }

    public function test_can_create_and_validate_token()
    {
        $userId = 1;
        $token = $this->redisTokenService->createToken($userId);

        $this->assertNotNull($token);
        $data = $this->redisTokenService->validateToken($token);

        $this->assertNotNull($data);
        $this->assertEquals($userId, $data['user_id']);
    }

    public function test_cannot_validate_invalid_token()
    {
        $data = $this->redisTokenService->validateToken('invalid-token');
        $this->assertNull($data);
    }

    public function test_can_delete_token()
    {
        $userId = 1;
        $token = $this->redisTokenService->createToken($userId);

        $this->redisTokenService->deleteToken($token);
        $data = $this->redisTokenService->validateToken($token);

        $this->assertNull($data);
    }
}
