<?php

namespace App\Services;

use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

class RedisTokenService
{
    protected $prefix = 'auth_token:';
    protected $ttl = 3600; // 1 hour

    public function __construct()
    {
        $ttl = env('REDIS_TOKEN_TTL', 3600);
        $this->ttl = is_numeric($ttl) && (int) $ttl > 0 ? (int) $ttl : 3600;
    }

    public function createToken($userId, $tokenName = 'auth_token')
    {
        $token = Str::random(80);
        $hashedToken = hash('sha256', $token);

        $key = $this->prefix . $hashedToken;

        Redis::setex($key, $this->ttl, json_encode([
            'user_id' => $userId,
            'name' => $tokenName,
            'created_at' => now()->toDateTimeString(),
        ]));

        return $token;
    }

    public function validateToken($token)
    {
        $hashedToken = hash('sha256', $token);
        $key = $this->prefix . $hashedToken;

        $data = Redis::get($key);

        return $data ? json_decode($data, true) : null;
    }

    public function refreshToken($token)
    {
        if (!is_string($token) || $token === '') {
            return false;
        }

        $hashedToken = hash('sha256', $token);
        $key = $this->prefix . $hashedToken;

        return (bool) Redis::expire($key, $this->ttl);
    }

    public function deleteToken($token)
    {
        $hashedToken = hash('sha256', $token);
        $key = $this->prefix . $hashedToken;

        return Redis::del($key);
    }
}
