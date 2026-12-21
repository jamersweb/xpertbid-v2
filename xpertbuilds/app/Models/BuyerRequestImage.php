<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BuyerRequestImage extends Model
{
    protected $appends = ['url'];

    protected $fillable = [
        'buyer_request_id',
        'path',
        'sort_order',
    ];

    public function getUrlAttribute(): string
    {
        $path = ltrim((string) $this->path, '/');
        return '/' . $path;
    }

    public function buyerRequest(): BelongsTo
    {
        return $this->belongsTo(BuyerRequest::class);
    }
}

