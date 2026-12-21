<?php

namespace App\Console\Commands;

use App\Models\Listing;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class ExpireFeaturedListings extends Command
{
    protected $signature = 'listings:expire-featured';

    protected $description = 'Unfeature listings whose featured_until timestamp has expired';

    public function handle(): int
    {
        Cache::forever('featured_expire_last_run_at', now()->toDateTimeString());

        $expiredCount = Listing::query()
            ->where('is_featured', true)
            ->whereNotNull('featured_until')
            ->where('featured_until', '<=', now())
            ->update([
                'is_featured' => false,
                'featured_until' => null,
            ]);

        $this->info("Expired {$expiredCount} featured listing(s).");

        return self::SUCCESS;
    }
}

