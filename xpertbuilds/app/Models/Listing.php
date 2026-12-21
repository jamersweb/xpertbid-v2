<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Listing extends Model
{
    use HasFactory, SoftDeletes;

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
        'featured_until',
        'status',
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
        'winner_id',
        'winning_bid_amount',
        'category_features',
        'slug',
        'meta_title',
        'meta_description',
        'canonical_url',
        'schema_markup',
        'og_image',
        'seo_keywords',
        'robots',
        'views',
        'pending_changes',
        'pending_changes_at',
    ];

    protected function casts(): array
    {
        return [
            'images' => 'array',
            'videos' => 'array',
            'variations' => 'array',
            'category_features' => 'array',
            'is_featured' => 'boolean',
            'featured_until' => 'datetime',
            'price' => 'float',
            'discount_value' => 'float',
            'minimum_bid' => 'float',
            'market_price' => 'float',
            'winning_bid_amount' => 'float',
            'latitude' => 'float',
            'longitude' => 'float',
            'stock' => 'integer',
            'views' => 'integer',
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'pending_changes' => 'array',
            'pending_changes_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $listing) {
            if (empty($listing->slug)) {
                $base = Str::slug((string) $listing->title) ?: 'listing';
                $slug = $base;
                $counter = 1;
                while (static::withTrashed()->where('slug', $slug)->exists()) {
                    $slug = $base.'-'.$counter++;
                }
                $listing->slug = $slug;
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function winner()
    {
        return $this->belongsTo(User::class, 'winner_id');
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

    public function bids()
    {
        return $this->hasMany(Bid::class)->orderByDesc('bid_amount')->orderByDesc('id');
    }

    public function highestBid()
    {
        return $this->hasOne(Bid::class)->ofMany('bid_amount', 'max');
    }
}

