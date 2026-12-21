<?php

namespace App\Support\Sso;

use App\Models\User;

class SsoSignature
{
    public static function sign(int $timestamp, string $rawBody, string $secret): string
    {
        return hash_hmac('sha256', $timestamp.'.'.$rawBody, $secret);
    }

    public static function verify(string $signature, int $timestamp, string $rawBody, string $secret, int $maxAgeSeconds = 300): bool
    {
        if ($secret === '' || $signature === '' || $timestamp <= 0) {
            return false;
        }

        if (abs(time() - $timestamp) > $maxAgeSeconds) {
            return false;
        }

        $expected = self::sign($timestamp, $rawBody, $secret);

        return hash_equals($expected, $signature);
    }

    /**
     * @return array<string, mixed>
     */
    public static function userPayload(User $user): array
    {
        $user->loadMissing(['corporateVerification', 'individualVerification']);

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'profile_pic' => $user->profile_pic,
            'role' => $user->role,
            'is_corporate_verified' => $user->isCorporateVerified(),
            'is_verified' => $user->isCorporateVerified() || $user->isIndividualVerified(),
            'verification_type' => $user->publicVerificationType(),
            'email_verified_at' => optional($user->email_verified_at)?->toIso8601String(),
        ];
    }
}

