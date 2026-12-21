<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class ImportXpertBidListingsSeeder extends Seeder
{
    public function run(): void
    {
        $exportUrl = (string) config('services.xpertbid_export.url', 'https://xpertbid.com/api/export/xpertbuilds-listings');
        $exportToken = (string) config('services.xpertbid_export.token', 'xblist');

        $this->command?->info("Fetching active listings from {$exportUrl} ...");

        $response = Http::withOptions(['verify' => false])
            ->timeout(60)
            ->withHeaders(['X-Export-Token' => $exportToken])
            ->get($exportUrl, ['token' => $exportToken]);

        if (! $response->successful()) {
            $this->command?->error("Failed to fetch export API (HTTP {$response->status()}): " . Str::limit($response->body(), 200));
            return;
        }

        $payload = $response->json();
        $items = $payload['listings'] ?? [];

        if (! is_array($items) || empty($items)) {
            $this->command?->warn('No listings returned from export API.');
            return;
        }

        $this->command?->info('Fetched ' . count($items) . ' listings. Importing categories, sellers, images, and listings...');

        $baseUrl = rtrim(parse_url($exportUrl, PHP_URL_SCHEME) . '://' . parse_url($exportUrl, PHP_URL_HOST), '/');
        $importedCount = 0;
        $downloadedImages = 0;

        foreach ($items as $item) {
            if (empty($item['title'])) {
                continue;
            }

            $slug = Str::slug((string) ($item['slug'] ?: $item['title'])) ?: ('listing-' . ($item['id'] ?? Str::random(6)));

            // 1. Sync Seller by xpertbid_user_id (fallback email) so XpertBid sellers keep their own listings
            $sellerId = $this->resolveOrSyncSeller($item['seller'] ?? null, $baseUrl);

            // 2. Match Categories by slug / name
            [$categoryId, $subCategoryId, $childCategoryId] = $this->resolveCategories(
                $item['category'] ?? null,
                $item['sub_category'] ?? null,
                $item['child_category'] ?? null
            );

            // 3. Download Product Images Locally
            $localImages = $this->downloadListingImages($item['images'] ?? [], $slug, $downloadedImages);

            // 4. Map Fields Cleanly
            $rawType = strtolower((string) ($item['list_type'] ?? $item['listing_type'] ?? 'normal'));
            $listType = $rawType === 'auction' ? 'auction' : 'normal';

            $listingData = is_array($item['listing_data'] ?? null) ? $item['listing_data'] : [];
            $features = is_array($item['category_features'] ?? null) ? $item['category_features'] : [];

            if (! empty($item['product_condition']) && ! isset($features['condition'])) {
                $features['condition'] = ucfirst((string) $item['product_condition']);
            }
            if (! empty($item['product_year']) && ! isset($features['year'])) {
                $features['year'] = (string) $item['product_year'];
            }

            $location = is_array($item['location'] ?? null) ? $item['location'] : [];
            $country = $location['country'] ?? ($listingData['product_location'] ?? 'Pakistan');
            $state = $location['state'] ?? null;
            $city = $location['city'] ?? null;

            $priceVal = is_numeric($item['price'] ?? null)
                ? (float) $item['price']
                : (is_numeric($item['buy_now_price'] ?? null) ? (float) $item['buy_now_price'] : null);

            $minBidVal = is_numeric($item['minimum_bid'] ?? null) ? (float) $item['minimum_bid'] : null;
            $marketPriceVal = is_numeric($item['reserve_price'] ?? null)
                ? (float) $item['reserve_price']
                : $priceVal;

            $stockVal = is_numeric($item['stock'] ?? null) ? (int) $item['stock'] : null;
            $discountValue = is_numeric($item['discount_value'] ?? null) ? (float) $item['discount_value'] : null;
            $variations = is_array($item['variations'] ?? null) ? $item['variations'] : [];

            $startAt = ! empty($item['start_date']) ? $this->safeCarbon($item['start_date']) : null;
            $endAt = ! empty($item['end_date']) ? $this->safeCarbon($item['end_date']) : null;

            $isFeatured = (bool) ($item['is_featured'] ?? false);

            $record = [
                'user_id' => $sellerId,
                'list_type' => $listType,
                'category_id' => $categoryId,
                'sub_category_id' => $subCategoryId,
                'child_category_id' => $childCategoryId,
                'title' => (string) $item['title'],
                'description' => $item['description'] ?? null,
                'images' => $localImages,
                'videos' => [],
                'is_featured' => $isFeatured,
                'featured_until' => $isFeatured ? now()->addDays(30) : null,
                'status' => 'active',
                'country' => $country ?: 'Pakistan',
                'state' => $state,
                'city' => $city,
                'address' => collect([$city, $state, $country ?: 'Pakistan'])->filter()->implode(', '),
                'price' => $listType === 'normal' ? $priceVal : null,
                'variations' => $variations,
                'discount_type' => $item['discount_type'] ?? null,
                'discount_value' => $discountValue,
                'stock' => $listType === 'normal' ? $stockVal : null,
                'purchase_mode' => $listType === 'normal' ? 'checkout' : null,
                'minimum_bid' => $listType === 'auction' ? ($minBidVal ?? $priceVal ?? 1000) : null,
                'market_price' => $listType === 'auction' ? $marketPriceVal : null,
                'start_at' => $listType === 'auction' ? $startAt : null,
                'end_at' => $listType === 'auction' ? $endAt : null,
                'category_features' => $features,
                'meta_title' => Str::limit((string) $item['title'] . ' | XpertBuilds', 65, ''),
                'meta_description' => Str::limit(strip_tags((string) ($item['description'] ?? $item['title'])), 155, '...'),
                'og_image' => $localImages[0] ?? null,
                'robots' => 'index, follow',
                'views' => (int) ($item['views'] ?? 0),
            ];

            Listing::updateOrCreate(['slug' => $slug], $record);
            $importedCount++;
        }

        $this->command?->info("ImportXpertBidListingsSeeder complete: {$importedCount} listings imported, {$downloadedImages} image(s) downloaded locally.");
    }

    private function resolveOrSyncSeller(?array $seller, string $baseUrl): int
    {
        if (! $seller || empty($seller['id'])) {
            return (int) (User::query()->value('id') ?? 1);
        }

        $xbId = (int) $seller['id'];
        $email = ! empty($seller['email']) ? trim((string) $seller['email']) : null;
        $localAvatar = $this->downloadProfilePic($seller['profile_pic'] ?? null, $xbId, $baseUrl);

        // Match by xpertbid_user_id first, then fallback by email to avoid unique email collisions
        $user = User::query()->where('xpertbid_user_id', $xbId)->first();
        if (! $user && $email) {
            $user = User::query()->where('email', $email)->first();
        }

        $localRole = $user && in_array(strtolower((string) $user->role), ['admin', 'superadmin'], true)
            ? $user->role
            : (string) ($seller['role'] ?? 'user');

        $attributes = [
            'xpertbid_user_id' => $xbId,
            'name' => (string) ($seller['name'] ?? 'XpertBid Seller'),
            'email' => $email,
            'phone' => $seller['phone'] ?? null,
            'profile_pic' => $localAvatar ?? ($user?->profile_pic),
            'role' => $localRole,
            'is_verified' => (bool) ($seller['is_verified'] ?? false),
            'verification_type' => $seller['verification_type'] ?? null,
            'email_verified_at' => ! empty($seller['email_verified_at'])
                ? $this->safeCarbon($seller['email_verified_at'])
                : null,
        ];

        if ($user) {
            $user->update($attributes);
            return (int) $user->id;
        }

        $created = User::create($attributes);
        return (int) $created->id;
    }

    private function downloadProfilePic(?string $profilePic, int $xbId, string $baseUrl): ?string
    {
        if (! $profilePic) {
            return null;
        }

        $url = str_starts_with($profilePic, 'http://') || str_starts_with($profilePic, 'https://')
            ? $profilePic
            : $baseUrl . '/' . ltrim($profilePic, '/');

        $ext = strtolower(pathinfo((string) parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION) ?: 'webp');
        if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            $ext = 'webp';
        }

        $dir = public_path('assets/images/profile');
        if (! File::exists($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $relPath = "/assets/images/profile/xb-{$xbId}.{$ext}";
        $absPath = public_path(ltrim($relPath, '/'));

        if (File::exists($absPath) && File::size($absPath) > 0) {
            return $relPath;
        }

        try {
            $res = Http::withOptions(['verify' => false])->timeout(15)->get($url);
            if ($res->successful() && strlen($res->body()) > 100) {
                File::put($absPath, $res->body());
                return $relPath;
            }
        } catch (\Throwable) {
            // fallback to remote URL if download fails
        }

        return $url;
    }

    private function resolveCategories(?array $cat, ?array $sub, ?array $child): array
    {
        $categoryId = null;
        $subCategoryId = null;
        $childCategoryId = null;

        if ($cat) {
            $mainModel = Category::query()
                ->whereNull('parent_id')
                ->whereNull('sub_category_id')
                ->where(function ($q) use ($cat) {
                    $q->where('slug', $cat['slug'] ?? '')
                        ->orWhere('name', $cat['name'] ?? '');
                })
                ->first();
            $categoryId = $mainModel?->id;
        }

        if ($sub && $categoryId) {
            $subModel = Category::query()
                ->where('parent_id', $categoryId)
                ->whereNull('sub_category_id')
                ->where(function ($q) use ($sub) {
                    $q->where('slug', $sub['slug'] ?? '')
                        ->orWhere('name', $sub['name'] ?? '');
                })
                ->first();
            $subCategoryId = $subModel?->id;
        }

        if ($child && $subCategoryId) {
            $childModel = Category::query()
                ->where('sub_category_id', $subCategoryId)
                ->where(function ($q) use ($child) {
                    $q->where('slug', $child['slug'] ?? '')
                        ->orWhere('name', $child['name'] ?? '');
                })
                ->first();
            $childCategoryId = $childModel?->id;
        }

        return [$categoryId, $subCategoryId, $childCategoryId];
    }

    private function downloadListingImages(array $urls, string $slug, int &$downloadedImages): array
    {
        $localPaths = [];
        $dir = public_path("assets/images/listings/imported/{$slug}");
        $toDownload = [];

        foreach (array_values($urls) as $index => $url) {
            if (! is_string($url) || trim($url) === '') {
                continue;
            }

            $ext = strtolower(pathinfo((string) parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION) ?: 'webp');
            if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
                $ext = 'webp';
            }

            $num = $index + 1;
            $relPath = "/assets/images/listings/imported/{$slug}/{$num}.{$ext}";
            $absPath = public_path(ltrim($relPath, '/'));

            if (File::exists($absPath) && File::size($absPath) > 0) {
                $localPaths[$index] = $relPath;
                continue;
            }

            $toDownload[$index] = [
                'url' => $url,
                'rel' => $relPath,
                'abs' => $absPath,
            ];
        }

        if (! empty($toDownload)) {
            if (! File::exists($dir)) {
                File::makeDirectory($dir, 0755, true);
            }

            $responses = Http::pool(function ($pool) use ($toDownload) {
                $reqs = [];
                foreach ($toDownload as $idx => $meta) {
                    $reqs[$idx] = $pool->as((string) $idx)
                        ->withOptions(['verify' => false])
                        ->timeout(12)
                        ->get($meta['url']);
                }
                return $reqs;
            });

            foreach ($toDownload as $idx => $meta) {
                $res = $responses[(string) $idx] ?? null;
                if ($res instanceof \Illuminate\Http\Client\Response && $res->successful() && strlen($res->body()) > 100) {
                    File::put($meta['abs'], $res->body());
                    $localPaths[$idx] = $meta['rel'];
                    $downloadedImages++;
                }
            }
        }

        ksort($localPaths);

        return array_values($localPaths);
    }

    private function safeCarbon(mixed $value): ?Carbon
    {
        try {
            return Carbon::parse((string) $value);
        } catch (\Throwable) {
            return null;
        }
    }
}

