<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Spatie\Permission\Traits\HasRoles;

#[Fillable([
    'xpertbid_user_id',
    'name',
    'email',
    'phone',
    'address',
    'country',
    'state',
    'city',
    'area',
    'latitude',
    'longitude',
    'map_url',
    'password',
    'profile_pic',
    'role',
    'is_corporate_verified',
    'is_verified',
    'verification_type',
    'email_verified_at',
    'last_active_at',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasRoles;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_active_at' => 'datetime',
            'is_corporate_verified' => 'boolean',
            'is_verified' => 'boolean',
            'password' => 'hashed',
        ];
    }

    /**
     * Sync or create a local shadow user from XpertBid's canonical SSO payload.
     *
     * @param array<string, mixed> $payload
     */
    public static function syncFromXpertBid(array $payload): self
    {
        $existing = static::query()->where('xpertbid_user_id', (int) $payload['id'])->first();
        $localRole = $existing && in_array(strtolower((string) $existing->role), ['admin', 'superadmin'], true)
            ? $existing->role
            : (string) ($payload['role'] ?? 'User');

        return static::updateOrCreate(
            ['xpertbid_user_id' => (int) $payload['id']],
            [
                'name' => (string) ($payload['name'] ?? 'User'),
                'email' => $payload['email'] ?? null,
                'phone' => $payload['phone'] ?? null,
                'profile_pic' => $payload['profile_pic'] ?? null,
                'role' => $localRole,
                'is_corporate_verified' => (bool) ($payload['is_corporate_verified'] ?? false),
                'is_verified' => (bool) ($payload['is_verified'] ?? false),
                'verification_type' => $payload['verification_type'] ?? null,
                'email_verified_at' => ! empty($payload['email_verified_at'])
                    ? Carbon::parse($payload['email_verified_at'])
                    : null,
            ]
        );
    }

    public function buyerRequests()
    {
        return $this->hasMany(BuyerRequest::class);
    }

    public function buyerRequestOffers()
    {
        return $this->hasMany(BuyerRequestOffer::class, 'seller_id');
    }

    public function sellerBuyerRequestPreference()
    {
        return $this->hasOne(SellerBuyerRequestPreference::class);
    }
}
