<?php

namespace App\Http\Controllers;

use App\Models\DynamicField;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('query', ''));
        if (mb_strlen($q) < 2) {
            return response()->json(['listings' => []]);
        }

        $listings = Listing::query()
            ->with(['category:id,name'])
            ->where('status', 'active')
            ->where(function ($sub) use ($q) {
                $sub->where('title', 'like', "%{$q}%")
                    ->orWhere('slug', 'like', "%{$q}%")
                    ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$q}%"));
            })
            ->latest()
            ->limit(8)
            ->get(['id', 'category_id', 'title', 'slug', 'list_type', 'price', 'minimum_bid', 'images', 'videos']);

        return response()->json(['listings' => $listings]);
    }

    public function show(string $slug): Response
    {
        $listing = Listing::query()
            ->with([
                'user:id,name,profile_pic,role',
                'category:id,name,slug',
                'subCategory:id,name,slug',
                'childCategory:id,name,slug',
                'winner:id,name',
            ])
            ->where(function ($q) use ($slug) {
                $q->where('slug', $slug);
                if (ctype_digit($slug)) {
                    $q->orWhere('id', (int) $slug);
                }
            })
            ->firstOrFail();

        $user = Auth::user();
        $isOwner = $user && (int) $user->id === (int) $listing->user_id;
        $isAdmin = $user && in_array(strtolower((string) $user->role), ['admin', 'superadmin'], true);

        $publicStatuses = ['active', 'awarded', 'sold', 'ended', 'closed'];
        if (! in_array($listing->status, $publicStatuses, true) && ! $isOwner && ! $isAdmin) {
            abort(404);
        }

        $listing->increment('views');

        $highestBid = (float) ($listing->bids()->max('bid_amount') ?? 0);

        $bids = $listing->bids()
            ->with('user:id,name,profile_pic')
            ->limit(30)
            ->get()
            ->map(fn ($bid) => [
                'id' => $bid->id,
                'user_id' => $bid->user_id,
                'bid_amount' => (float) $bid->bid_amount,
                'currency' => $bid->currency,
                'bidder_name' => $bid->user?->name ?? 'Bidder',
                'bidder_avatar' => $bid->user?->profile_pic,
                'created_at' => $bid->created_at?->toIso8601String(),
            ])
            ->values();

        $catIds = array_filter([
            $listing->category_id,
            $listing->sub_category_id,
            $listing->child_category_id,
        ]);

        $fieldLabels = ! empty($catIds)
            ? DynamicField::query()
                ->whereIn('category_id', $catIds)
                ->pluck('label', 'field_name')
                ->toArray()
            : [];

        $related = Listing::query()
            ->with([
                'user:id,name,profile_pic',
                'category:id,name,slug',
            ])
            ->withCount('bids')
            ->withMax('bids', 'bid_amount')
            ->where('id', '!=', $listing->id)
            ->where('status', 'active')
            ->when($listing->category_id, fn ($q) => $q->where('category_id', $listing->category_id))
            ->latest()
            ->limit(8)
            ->get();

        return Inertia::render('Products/Show', [
            'listing' => $listing,
            'highestBid' => $highestBid,
            'bids' => $bids,
            'fieldLabels' => $fieldLabels,
            'related' => $related,
        ]);
    }
}

