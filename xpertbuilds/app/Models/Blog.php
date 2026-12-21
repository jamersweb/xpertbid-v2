<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Blog extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'slug',
        'content',
        'image',
        'user_id',
        'meta_title',
        'meta_description',
        'canonical_url',
        'schema_markup',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}

