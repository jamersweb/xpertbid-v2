<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Order extends Model
{
    protected $appends = [
        'receipt_image_url',
    ];

    protected $fillable = [
        'user_id',
        'order_number',
        'guest_token',
        'billing_name',
        'billing_email',
        'billing_phone',
        'billing_address_line1',
        'billing_address_line2',
        'billing_city',
        'billing_state',
        'billing_postal_code',
        'billing_country',
        'shipping_name',
        'shipping_email',
        'shipping_phone',
        'shipping_address_line1',
        'shipping_address_line2',
        'shipping_city',
        'shipping_state',
        'shipping_postal_code',
        'shipping_country',
        'subtotal',
        'tax',
        'shipping_cost',
        'total',
        'payment_method',
        'payment_status',
        'receipt_image',
        'status',
        'is_promotion',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'float',
            'tax' => 'float',
            'shipping_cost' => 'float',
            'total' => 'float',
        ];
    }

    public static function generateOrderNumber(): string
    {
        do {
            $number = 'ORD-' . strtoupper(Str::random(10));
        } while (static::where('order_number', $number)->exists());

        return $number;
    }

    public function getReceiptImageUrlAttribute(): ?string
    {
        if (! $this->receipt_image) {
            return null;
        }
        if (str_starts_with($this->receipt_image, 'http://') || str_starts_with($this->receipt_image, 'https://') || str_starts_with($this->receipt_image, '/')) {
            return $this->receipt_image;
        }
        return '/' . ltrim($this->receipt_image, '/');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}

