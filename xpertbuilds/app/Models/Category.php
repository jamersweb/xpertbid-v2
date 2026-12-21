<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class Category extends Model
{
    use HasFactory, SoftDeletes;

    protected $appends = [
        'image_url',
    ];

    protected $fillable = [
        'name',
        'slug',
        'image',
        'icon',
        'parent_id',
        'sub_category_id',
        'meta_title',
        'meta_description',
        'canonical_url',
        'seo_content',
        'seo_short_content',
        'schema_markup',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $cat) {
            if (empty($cat->slug)) {
                $cat->slug = Str::slug($cat->name, '-');
            }
        });
    }

    public function parentCategory()
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function subCategories()
    {
        return $this->hasMany(self::class, 'parent_id')
            ->whereNull('sub_category_id');
    }

    public function childCategories()
    {
        return $this->hasMany(self::class, 'sub_category_id');
    }

    public function childrenRecursive()
    {
        return $this->subCategories()->with('childrenRecursive');
    }

    public function getImageUrlAttribute(): ?string
    {
        if (! $this->image) {
            return null;
        }

        if (Str::startsWith($this->image, ['http://', 'https://'])) {
            return $this->image;
        }

        $imagePath = ltrim($this->image, '/');
        if (File::exists(public_path($imagePath))) {
            return asset($imagePath);
        }

        return asset('storage/'.$imagePath);
    }
}

