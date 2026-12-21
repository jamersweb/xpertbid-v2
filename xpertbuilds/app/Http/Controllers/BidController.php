<?php

namespace App\Http\Controllers;

use App\Mail\BidOutbidMail;
use App\Models\Bid;
use App\Models\Listing;
use App\Models\User;
use App\Services\MsgpkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BidController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = (int) Auth::id();
        $tab = in_array($request->input('status'), ['active', 'won', 'lost'], true)
            ? (string) $request->input('status')
            : 'active';

        $baseQuery = Listing::query()
            ->with(['category:id,name', 'user:id,name,profile_pic,is_verified'])
            ->where('list_type', 'auction')
            ->whereHas('bids', fn ($q) => $q->where('user_id', $userId))
            ->withMax('bids', 'bid_amount')
            ->withMax(['bids as my_highest_bid' => fn ($q) => $q->where('user_id', $userId)], 'bid_amount');

        if ($tab === 'active') {
            $baseQuery->where('status', 'active');
        } elseif ($tab === 'won') {
            $baseQuery->where('status', 'awarded')
                ->where('winner_id', $userId);
        } else {
            $baseQuery->whereIn('status', ['awarded', 'ended', 'closed'])
                ->where(function ($q) use ($userId) {
                    $q->whereNull('winner_id')->orWhere('winner_id', '!=', $userId);
                });
        }

        $listings = $baseQuery->latest()->paginate(12)->withQueryString();

        return Inertia::render('Bids/Index', [
            'listings' => $listings,
            'activeTab' => $tab,
        ]);
    }

    public function placeBid(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'listing_id' => ['required', 'integer', 'exists:listings,id'],
            'bid_amount' => ['required', 'numeric', 'min:1'],
        ]);

        $userId = (int) Auth::id();
        $newAmount = (float) $validated['bid_amount'];
        $previousBidderIds = [];

        $listing = DB::transaction(function () use ($validated, $userId, $newAmount, &$previousBidderIds) {
            /** @var Listing $listing */
            $listing = Listing::query()->whereKey($validated['listing_id'])->lockForUpdate()->firstOrFail();

            if ((int) $listing->user_id === $userId) {
                throw ValidationException::withMessages([
                    'bid_amount' => 'You cannot bid on your own listing.',
                ]);
            }

            if ($listing->list_type !== 'auction' || $listing->status !== 'active') {
                throw ValidationException::withMessages([
                    'bid_amount' => 'This auction is not currently active.',
                ]);
            }

            if ($listing->start_at && now()->lt($listing->start_at)) {
                throw ValidationException::withMessages([
                    'bid_amount' => 'This auction has not started yet.',
                ]);
            }

            if ($listing->end_at && now()->gte($listing->end_at)) {
                throw ValidationException::withMessages([
                    'bid_amount' => 'This auction has already ended.',
                ]);
            }

            $minBid = (float) ($listing->minimum_bid ?? 1);
            if ($newAmount < $minBid) {
                throw ValidationException::withMessages([
                    'bid_amount' => 'Bid must be at least '.number_format($minBid).' PKR.',
                ]);
            }

            $currentHighest = (float) ($listing->bids()->max('bid_amount') ?? 0);
            if ($currentHighest > 0 && $newAmount <= $currentHighest) {
                throw ValidationException::withMessages([
                    'bid_amount' => 'Your bid must be higher than '.number_format($currentHighest).' PKR.',
                ]);
            }

            $previousBidderIds = $listing->bids()
                ->reorder()
                ->where('user_id', '!=', $userId)
                ->distinct()
                ->pluck('user_id')
                ->all();

            Bid::create([
                'listing_id' => $listing->id,
                'user_id' => $userId,
                'bid_amount' => $newAmount,
                'currency' => 'PKR',
                'bid_source' => 'web',
            ]);

            // Anti-sniping: extend end_at by 15 minutes if bid is placed within final 5 minutes
            if ($listing->end_at && now()->addMinutes(5)->gte($listing->end_at)) {
                $listing->update([
                    'end_at' => $listing->end_at->copy()->addMinutes(15),
                ]);
            }

            return $listing;
        });

        // Notify previous bidders safely after transaction commit
        if (! empty($previousBidderIds)) {
            $bidders = User::query()->whereIn('id', $previousBidderIds)->get(['id', 'name', 'email', 'phone']);
            $msgpk = app(MsgpkService::class);
            foreach ($bidders as $bidder) {
                $emailSent = false;
                if ($bidder->email) {
                    try {
                        Mail::to($bidder->email)->send(new BidOutbidMail($listing, $newAmount, $bidder->name));
                        $emailSent = true;
                    } catch (\Throwable $e) {
                        Log::warning('Outbid email failed', ['user_id' => $bidder->id, 'error' => $e->getMessage()]);
                    }
                }

                if (! $emailSent && $bidder->phone && $msgpk->isConfigured()) {
                    $waText = "You have been outbid on \"{$listing->title}\" on XpertBuilds. New highest bid: " . number_format($newAmount) . ' PKR. Visit ' . route('product.show', $listing->slug);
                    $msgpk->sendWhatsApp($bidder->phone, $waText);
                }
            }
        }

        return back()->with('success', 'Your bid of '.number_format($newAmount).' PKR has been placed!');
    }
}

