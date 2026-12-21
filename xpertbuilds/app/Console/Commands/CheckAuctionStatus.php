<?php

namespace App\Console\Commands;

use App\Mail\AuctionResultMail;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class CheckAuctionStatus extends Command
{
    protected $signature = 'auction:check-status';

    protected $description = 'Close expired auctions, select highest-bid winners, and notify participants.';

    public function handle(): int
    {
        Cache::forever('auction_status_last_checked_at', now()->toDateTimeString());

        $expiredIds = Listing::query()
            ->where('list_type', 'auction')
            ->where('status', 'active')
            ->whereNotNull('end_at')
            ->where('end_at', '<=', now())
            ->pluck('id');

        if ($expiredIds->isEmpty()) {
            $this->info('No expired active auctions found.');

            return self::SUCCESS;
        }

        $processed = 0;

        foreach ($expiredIds as $id) {
            $outcome = DB::transaction(function () use ($id) {
                /** @var Listing|null $listing */
                $listing = Listing::query()
                    ->with(['user:id,name,email'])
                    ->whereKey($id)
                    ->where('status', 'active')
                    ->lockForUpdate()
                    ->first();

                if (! $listing || ! $listing->end_at || $listing->end_at->gt(now())) {
                    return null;
                }

                $highestBid = $listing->bids()
                    ->orderByDesc('bid_amount')
                    ->orderBy('id')
                    ->first();

                if ($highestBid) {
                    $listing->update([
                        'winner_id' => $highestBid->user_id,
                        'winning_bid_amount' => $highestBid->bid_amount,
                        'status' => 'awarded',
                    ]);

                    $loserIds = $listing->bids()
                        ->reorder()
                        ->where('user_id', '!=', $highestBid->user_id)
                        ->distinct()
                        ->pluck('user_id')
                        ->all();

                    return [
                        'listing' => $listing,
                        'result' => 'awarded',
                        'winner_id' => $highestBid->user_id,
                        'winning_amount' => (float) $highestBid->bid_amount,
                        'loser_ids' => $loserIds,
                    ];
                }

                $listing->update(['status' => 'closed']);

                return [
                    'listing' => $listing,
                    'result' => 'closed',
                    'winner_id' => null,
                    'winning_amount' => 0.0,
                    'loser_ids' => [],
                ];
            });

            if (! $outcome) {
                continue;
            }

            $processed++;
            $listing = $outcome['listing'];

            // Notify seller
            if ($listing->user?->email) {
                $this->sendSafely(
                    $listing->user->email,
                    new AuctionResultMail(
                        $listing,
                        'seller',
                        $outcome['result'],
                        $outcome['winning_amount'],
                        $listing->user->name ?? 'Seller'
                    )
                );
            }

            // Notify winner & losers if awarded
            if ($outcome['result'] === 'awarded') {
                $winner = User::query()->find($outcome['winner_id'], ['id', 'name', 'email']);
                if ($winner?->email) {
                    $this->sendSafely(
                        $winner->email,
                        new AuctionResultMail(
                            $listing,
                            'winner',
                            'awarded',
                            $outcome['winning_amount'],
                            $winner->name ?? 'Winner'
                        )
                    );
                }

                if (! empty($outcome['loser_ids'])) {
                    $losers = User::query()->whereIn('id', $outcome['loser_ids'])->get(['id', 'name', 'email']);
                    foreach ($losers as $loser) {
                        if ($loser->email) {
                            $this->sendSafely(
                                $loser->email,
                                new AuctionResultMail(
                                    $listing,
                                    'loser',
                                    'awarded',
                                    $outcome['winning_amount'],
                                    $loser->name ?? 'Bidder'
                                )
                            );
                        }
                    }
                }
            }
        }

        $this->info("Processed {$processed} expired auction(s).");

        return self::SUCCESS;
    }

    protected function sendSafely(string $email, AuctionResultMail $mail): void
    {
        try {
            Mail::to($email)->send($mail);
        } catch (\Throwable $e) {
            Log::warning('Auction result email failed', [
                'email' => $email,
                'error' => $e->getMessage(),
            ]);
        }
    }
}

