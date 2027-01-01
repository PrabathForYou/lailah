<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Http\Requests\AddUserRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function store(AddUserRequest $request)
    {
        $user = new User();
        $user->user_type = $request->userType;
        $user->first_name = $request->firstName;
        $user->last_name = $request->lastName;
        $user->full_name = $request->fullName;
        $user->code = $request->code ?? null;
        $user->address = $request->address ?? null;
        $user->email = $request->email;
        $user->password = bcrypt($request->password);
        $user->save();

        return response()->json(['message' => 'User created successfully', 'user' => $user], 201);
    }

    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        return response()->json([
            'id' => $user->id,
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'full_name' => $user->full_name,
            'user_type' => $user->user_type,
            'code' => $user->code,
            'address' => $user->address,
            'email' => $user->email,
            'role' => $user->role,
            'is_admin' => $user->is_admin,
        ], 200);
    }
}
