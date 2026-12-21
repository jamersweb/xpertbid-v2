<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class ExportListingsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $configuredToken = (string) config('services.xpertbuilds_export.token', '');
        if ($configuredToken === '') {
            return response()->json([
                'message' => 'Export token is not configured (XPERTBUILDS_EXPORT_TOKEN missing in .env).',
            ], 503);
        }

        $providedToken = (string) ($request->header('X-Export-Token') ?: $request->query('token', ''));
        if ($providedToken === '' || ! hash_equals($configuredToken, $providedToken)) {
            return response()->json([
                'message' => 'Unauthorized: invalid or missing export token.',
            ], 401);
        }

        $rawIds = $request->query('category_ids');
        if (is_string($rawIds) && trim($rawIds) !== '') {
            $categoryIds = collect(explode(',', $rawIds))
                ->map(fn ($v) => (int) trim($v))
                ->filter(fn ($v) => $v > 0)
                ->unique()
                ->values()
                ->all();
        } else {
            $categoryIds = [222, 1176, 1307];
        }

        if (empty($categoryIds)) {
            return response()->json([
                'message' => 'No valid category_ids provided.',
            ], 422);
        }

        $query = Listing::query()
            ->where('status', 'active')
            ->whereIn('category_id', $categoryIds);

        if (Schema::hasColumn('listings', 'is_draft')) {
            $query->where(function ($q) {
                $q->whereNull('is_draft')->orWhere('is_draft', false);
            });
        }

        $listings = $query
            ->with([
                'user:id,name,email,phone,profile_pic,role,is_verified,verification_type,email_verified_at',
                'category:id,name,slug',
                'subCategory:id,name,slug',
                'childCategory:id,name,slug',
                'country:id,name',
                'state:id,name',
                'city:id,name',
            ])
            ->orderBy('id')
            ->get();

        $data = $listings->map(function (Listing $listing) {
            $images = collect([$listing->image_url])
                ->merge(is_array($listing->album_urls) ? $listing->album_urls : [])
                ->filter(fn ($url) => is_string($url) && trim($url) !== '')
                ->unique()
                ->values()
                ->all();

            $seller = $listing->user;

            return [
                'id' => $listing->id,
                'title' => $listing->title,
                'slug' => $listing->slug,
                'description' => $listing->description,
                'list_type' => $listing->list_type ?: ($listing->listing_type === 'auction' ? 'auction' : 'normal'),
                'listing_type' => $listing->listing_type,
                'status' => $listing->status,
                'is_featured' => (bool) $listing->is_featured,
                'featured_name' => $listing->featured_name,
                'views' => (int) ($listing->views ?? 0),

                // Pricing, Stock & Auction fields
                'price' => $listing->price,
                'buy_now_price' => $listing->buy_now_price,
                'stock' => $listing->stock,
                'discount_type' => $listing->discount_type,
                'discount_value' => $listing->discount_value,
                'variations' => $listing->variations,
                'minimum_bid' => $listing->minimum_bid,
                'reserve_price' => $listing->reserve_price,
                'start_date' => $listing->start_date,
                'end_date' => $listing->end_date,
                'product_condition' => $listing->product_condition,
                'product_year' => $listing->product_year,
                'youtube_video_id' => $listing->youtube_video_id,

                // Dynamic features & raw listing_data
                'category_features' => $listing->category_features,
                'listing_data' => $listing->listing_data,

                // Category Hierarchy (for slug/name mapping on target site)
                'category' => $listing->category ? [
                    'id' => $listing->category->id,
                    'name' => $listing->category->name,
                    'slug' => $listing->category->slug,
                ] : null,
                'sub_category' => $listing->subCategory ? [
                    'id' => $listing->subCategory->id,
                    'name' => $listing->subCategory->name,
                    'slug' => $listing->subCategory->slug,
                ] : null,
                'child_category' => $listing->childCategory ? [
                    'id' => $listing->childCategory->id,
                    'name' => $listing->childCategory->name,
                    'slug' => $listing->childCategory->slug,
                ] : null,

                // Location names
                'location' => [
                    'country' => $listing->country?->name,
                    'state' => $listing->state?->name,
                    'city' => $listing->city?->name,
                ],

                // Seller payload compatible with User::syncFromXpertBid()
                'seller' => $seller ? [
                    'id' => $seller->id,
                    'name' => $seller->name,
                    'email' => $seller->email,
                    'phone' => $seller->phone,
                    'profile_pic' => $seller->profile_pic,
                    'role' => $seller->role,
                    'is_verified' => (bool) ($seller->is_verified ?? false),
                    'verification_type' => $seller->verification_type,
                    'email_verified_at' => $seller->email_verified_at?->toIso8601String(),
                ] : null,

                // Media URLs
                'image_url' => $listing->image_url,
                'album_urls' => $listing->album_urls,
                'images' => $images,

                'created_at' => $listing->created_at?->toIso8601String(),
                'updated_at' => $listing->updated_at?->toIso8601String(),
            ];
        })->values();

        return response()->json([
            'success' => true,
            'category_ids' => $categoryIds,
            'count' => $data->count(),
            'listings' => $data,
        ]);
    }
}

