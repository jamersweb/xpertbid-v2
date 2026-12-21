<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Bid;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BidController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $listingId = trim((string) $request->input('listing_id', ''));

        $bids = Bid::query()
            ->with([
                'listing:id,title,slug,minimum_bid,status',
                'user:id,name,email',
            ])
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->whereHas('listing', fn ($lq) => $lq->where('title', 'like', "%{$search}%"))
                        ->orWhereHas('user', fn ($uq) => $uq
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->when($listingId !== '', fn ($q) => $q->where('listing_id', (int) $listingId))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $auctions = Listing::query()
            ->where('list_type', 'auction')
            ->orderByDesc('id')
            ->get(['id', 'title', 'slug', 'minimum_bid', 'status']);

        $users = User::query()
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        return Inertia::render('Admin/Bids/Index', [
            'bids' => $bids,
            'auctions' => $auctions,
            'users' => $users,
            'filters' => [
                'search' => $search,
                'listing_id' => $listingId,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'listing_id' => ['required', 'integer', 'exists:listings,id'],
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'bid_amount' => ['required', 'numeric', 'min:1'],
            'bid_source' => ['nullable', 'string', 'max:30'],
        ]);

        Bid::create([
            'listing_id' => (int) $validated['listing_id'],
            'user_id' => (int) $validated['user_id'],
            'bid_amount' => (float) $validated['bid_amount'],
            'currency' => 'PKR',
            'bid_source' => $validated['bid_source'] ?: 'admin',
        ]);

        return back()->with('success', 'Bid created successfully.');
    }

    public function update(Request $request, Bid $bid): RedirectResponse
    {
        $validated = $request->validate([
            'listing_id' => ['required', 'integer', 'exists:listings,id'],
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'bid_amount' => ['required', 'numeric', 'min:1'],
            'bid_source' => ['nullable', 'string', 'max:30'],
        ]);

        $bid->update([
            'listing_id' => (int) $validated['listing_id'],
            'user_id' => (int) $validated['user_id'],
            'bid_amount' => (float) $validated['bid_amount'],
            'bid_source' => $validated['bid_source'] ?: $bid->bid_source,
        ]);

        return back()->with('success', 'Bid updated successfully.');
    }

    public function destroy(Bid $bid): RedirectResponse
    {
        $bid->delete();

        return back()->with('success', 'Bid deleted.');
    }
}

