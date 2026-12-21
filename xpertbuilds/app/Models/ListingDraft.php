<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ListingDraft extends Model
{
    protected $fillable = [
        'user_id',
        'list_type',
        'category_id',
        'sub_category_id',
        'child_category_id',
        'title',
        'description',
        'images',
        'videos',
        'is_featured',
        'address',
        'country',
        'state',
        'city',
        'area',
        'latitude',
        'longitude',
        'map_url',
        'price',
        'variations',
        'discount_type',
        'discount_value',
        'stock',
        'purchase_mode',
        'minimum_bid',
        'market_price',
        'start_at',
        'end_at',
        'category_features',
    ];

    protected function casts(): array
    {
        return [
            'images' => 'array',
            'videos' => 'array',
            'variations' => 'array',
            'category_features' => 'array',
            'is_featured' => 'boolean',
            'price' => 'float',
            'discount_value' => 'float',
            'minimum_bid' => 'float',
            'market_price' => 'float',
            'latitude' => 'float',
            'longitude' => 'float',
            'stock' => 'integer',
            'start_at' => 'datetime',
            'end_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function category()
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function subCategory()
    {
        return $this->belongsTo(Category::class, 'sub_category_id');
    }

    public function childCategory()
    {
        return $this->belongsTo(Category::class, 'child_category_id');
    }
}

