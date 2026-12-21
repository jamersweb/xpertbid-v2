<?php

namespace App\Http\Controllers;

use App\Models\Favorite;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FavoritesController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $favorites = Favorite::query()
            ->where('user_id', $user->id)
            ->with([
                'listing' => function ($q) {
                    $q->with([
                        'user:id,name,profile_pic',
                        'category:id,name,slug',
                    ])
                        ->withCount('bids')
                        ->withMax('bids', 'bid_amount');
                },
            ])
            ->latest('id')
            ->get()
            ->pluck('listing')
            ->filter(fn ($listing) => $listing !== null)
            ->values();

        return Inertia::render('Favorites/Index', [
            'favorites' => $favorites,
        ]);
    }

    public function toggle(Request $request)
    {
        $validated = $request->validate([
            'listing_id' => ['required', 'integer', 'exists:listings,id'],
        ]);

        $user = $request->user();
        $listingId = (int) $validated['listing_id'];

        $existing = Favorite::query()
            ->where('user_id', $user->id)
            ->where('listing_id', $listingId)
            ->first();

        if ($existing) {
            $existing->delete();
            $favorited = false;
            $message = 'Removed from favorites.';
        } else {
            Favorite::create([
                'user_id' => $user->id,
                'listing_id' => $listingId,
            ]);
            $favorited = true;
            $message = 'Added to favorites.';
        }

        if ($request->wantsJson() || $request->expectsJson()) {
            return response()->json([
                'success' => true,
                'favorited' => $favorited,
                'message' => $message,
            ]);
        }

        return redirect()->back(303)->with('success', $message);
    }
}

