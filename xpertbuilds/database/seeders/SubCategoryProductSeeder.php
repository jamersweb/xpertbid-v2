<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class SubCategoryProductSeeder extends Seeder
{
    private const LOCATIONS = [
        ['city' => 'Lahore', 'state' => 'Punjab', 'area' => 'DHA Phase 6', 'address' => 'Main Boulevard, DHA Phase 6, Lahore', 'lat' => 31.4697, 'lng' => 74.4426],
        ['city' => 'Karachi', 'state' => 'Sindh', 'area' => 'Clifton Block 5', 'address' => 'Shahrah-e-Firdousi, Clifton Block 5, Karachi', 'lat' => 24.8138, 'lng' => 67.0299],
        ['city' => 'Islamabad', 'state' => 'Islamabad Capital Territory', 'area' => 'Sector F-10', 'address' => 'Markaz F-10, Islamabad', 'lat' => 33.6938, 'lng' => 73.0110],
        ['city' => 'Rawalpindi', 'state' => 'Punjab', 'area' => 'Bahria Town Phase 7', 'address' => 'Spring North Commercial, Bahria Town Phase 7, Rawalpindi', 'lat' => 33.5126, 'lng' => 73.0951],
        ['city' => 'Faisalabad', 'state' => 'Punjab', 'area' => 'Peoples Colony', 'address' => 'D Ground Commercial, Peoples Colony, Faisalabad', 'lat' => 31.4106, 'lng' => 73.1120],
        ['city' => 'Multan', 'state' => 'Punjab', 'area' => 'Model Town', 'address' => 'Northern Bypass, Model Town, Multan', 'lat' => 30.2215, 'lng' => 71.4832],
    ];

    private const BRANDS = [
        'Properties' => ['XpertRealty', 'PakLand Developers', 'Capital Estates', 'Crescent Builders', 'UrbanAxis'],
        'Home Renovation' => ['Grohe Studio', 'Master Tiles', 'Bosch Home', 'Dulux Pro', 'Interwood Studio', 'orientCraft'],
        'Home Builder' => ['Maple Leaf', 'Amreli Steels', 'DuraFlow', 'Pakistan Cables', 'Hilti Pro', 'Sika Pakistan'],
    ];

    private const SERIES_LABELS = [
        'normal' => ['Pro Edition', 'Signature Series', 'Contractor Pack'],
        'auction' => ['Premier Lot', 'Wholesale Bundle', 'Reserve Release'],
    ];

    private const PALETTES = [
        'Properties' => [
            ['bg' => [18, 42, 76], 'accent' => [59, 130, 246], 'pill' => [37, 99, 235]],
            ['bg' => [24, 54, 72], 'accent' => [14, 165, 233], 'pill' => [2, 132, 199]],
            ['bg' => [30, 41, 59], 'accent' => [99, 102, 241], 'pill' => [79, 70, 229]],
        ],
        'Home Renovation' => [
            ['bg' => [24, 58, 52], 'accent' => [16, 185, 129], 'pill' => [5, 150, 105]],
            ['bg' => [49, 46, 68], 'accent' => [245, 158, 11], 'pill' => [217, 119, 6]],
            ['bg' => [38, 45, 61], 'accent' => [56, 189, 248], 'pill' => [14, 165, 233]],
        ],
        'Home Builder' => [
            ['bg' => [55, 39, 28], 'accent' => [249, 115, 22], 'pill' => [234, 88, 12]],
            ['bg' => [35, 39, 47], 'accent' => [234, 179, 8], 'pill' => [202, 138, 4]],
            ['bg' => [31, 45, 61], 'accent' => [20, 184, 166], 'pill' => [13, 148, 136]],
        ],
    ];

    public function run(): void
    {
        $userIds = User::query()
            ->whereIn('id', [8, 1, 9, 10])
            ->pluck('id')
            ->all();

        if (empty($userIds)) {
            $fallbackUserId = User::query()->value('id');
            if (! $fallbackUserId) {
                $this->command?->error('No users found in database. Please seed users first.');
                return;
            }
            $userIds = [$fallbackUserId];
        }

        $imageDir = public_path('assets/images/seeded-products');
        if (! File::exists($imageDir)) {
            File::makeDirectory($imageDir, 0755, true);
        }

        $mainCategories = Category::query()
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->with(['subCategories.childCategories'])
            ->orderBy('id')
            ->get();

        $totalCreated = 0;
        $normalCount = 0;
        $auctionCount = 0;
        $usedSlugs = [];
        $usedImages = [];

        $now = now();
        $endAt = $now->copy()->addWeek();

        $globalIndex = 0;

        foreach ($mainCategories as $main) {
            $brands = self::BRANDS[$main->name] ?? ['XpertBuilds Pro', 'Apex Materials', 'PrimeBuild'];

            foreach ($main->subCategories as $sub) {
                $children = $sub->childCategories->values();
                $childCount = $children->count();

                foreach (['normal', 'auction'] as $listType) {
                    for ($i = 1; $i <= 3; $i++) {
                        $globalIndex++;
                        $child = $childCount > 0 ? $children[($globalIndex - 1) % $childCount] : null;
                        $loc = self::LOCATIONS[($globalIndex - 1) % count(self::LOCATIONS)];
                        $brand = $brands[($globalIndex - 1) % count($brands)];
                        $series = self::SERIES_LABELS[$listType][$i - 1];
                        $sellerId = $userIds[($globalIndex - 1) % count($userIds)];

                        $focusLabel = $child ? $child->name : $sub->name;
                        $title = $this->buildUniqueTitle($main->name, $sub->name, $focusLabel, $series, $loc['city'], $i, $listType);
                        $slug = Str::slug($title);

                        // Guarantee uniqueness of slug and image filename
                        while (isset($usedSlugs[$slug])) {
                            $slug .= '-' . $globalIndex;
                        }
                        $usedSlugs[$slug] = true;

                        $imageRelPath = '/assets/images/seeded-products/' . $slug . '.webp';
                        while (isset($usedImages[$imageRelPath])) {
                            $slug .= '-v' . $globalIndex;
                            $imageRelPath = '/assets/images/seeded-products/' . $slug . '.webp';
                        }
                        $usedImages[$imageRelPath] = true;

                        $pricing = $this->buildPricing($main->name, $sub->name, $globalIndex, $listType);

                        // Generate unique WebP image for this exact product
                        $this->generateUniqueProductImage(
                            public_path(ltrim($imageRelPath, '/')),
                            $main->name,
                            $sub->name,
                            $title,
                            $listType,
                            $pricing['display_badge'],
                            $loc['city'],
                            $globalIndex
                        );

                        $features = $this->buildCategoryFeatures($main->name, $sub->name, $focusLabel, $brand, $loc['city'], $globalIndex);
                        $description = $this->buildDescription($title, $main->name, $sub->name, $focusLabel, $brand, $loc, $listType, $features);

                        $payload = [
                            'user_id' => $sellerId,
                            'list_type' => $listType,
                            'category_id' => $main->id,
                            'sub_category_id' => $sub->id,
                            'child_category_id' => $child?->id,
                            'title' => $title,
                            'description' => $description,
                            'images' => [$imageRelPath],
                            'videos' => [],
                            'is_featured' => ($i === 1 && $listType === 'auction') || ($i === 1 && $globalIndex % 4 === 1),
                            'status' => 'active',
                            'address' => $loc['address'],
                            'country' => 'Pakistan',
                            'state' => $loc['state'],
                            'city' => $loc['city'],
                            'area' => $loc['area'],
                            'latitude' => $loc['lat'],
                            'longitude' => $loc['lng'],
                            'category_features' => $features,
                            'meta_title' => Str::limit($title . ' | XpertBuilds', 65, ''),
                            'meta_description' => Str::limit(strip_tags($description), 155, '...'),
                            'og_image' => $imageRelPath,
                            'seo_keywords' => implode(', ', array_filter([$sub->name, $focusLabel, $main->name, $loc['city'], 'XpertBuilds'])),
                            'robots' => 'index, follow',
                            'views' => 25 + (($globalIndex * 17) % 280),
                        ];

                        if ($listType === 'normal') {
                            $payload['price'] = $pricing['price'];
                            $payload['discount_type'] = $pricing['discount_type'];
                            $payload['discount_value'] = $pricing['discount_value'];
                            $payload['stock'] = 3;
                            $payload['purchase_mode'] = 'checkout';
                            $payload['minimum_bid'] = null;
                            $payload['market_price'] = null;
                            $payload['start_at'] = null;
                            $payload['end_at'] = null;
                            $normalCount++;
                        } else {
                            $payload['price'] = null;
                            $payload['discount_type'] = null;
                            $payload['discount_value'] = null;
                            $payload['stock'] = null;
                            $payload['purchase_mode'] = null;
                            $payload['minimum_bid'] = $pricing['minimum_bid'];
                            $payload['market_price'] = $pricing['market_price'];
                            $payload['start_at'] = $now;
                            $payload['end_at'] = $endAt;
                            $auctionCount++;
                        }

                        Listing::updateOrCreate(['slug' => $slug], $payload);
                        $totalCreated++;
                    }
                }
            }
        }

        $this->command?->info("SubCategoryProductSeeder complete: {$totalCreated} products seeded ({$normalCount} normal with stock=3, {$auctionCount} auction ending in 1 week).");
    }

    private function buildUniqueTitle(
        string $mainName,
        string $subName,
        string $focusLabel,
        string $series,
        string $city,
        int $slot,
        string $listType
    ): string {
        if ($mainName === 'Properties') {
            $sizes = ['5 Marla', '10 Marla', '1 Kanal'];
            $size = $sizes[($slot - 1) % count($sizes)];
            $action = stripos($subName, 'Rent') !== false ? 'Rental' : 'Prime';
            return "{$size} {$focusLabel} ({$action} {$series}) in {$city}";
        }

        if ($mainName === 'Home Renovation') {
            return "{$focusLabel} - {$subName} {$series} #{$slot} ({$city})";
        }

        return "{$focusLabel} - {$series} Supply #{$slot} ({$city})";
    }

    private function buildPricing(string $mainName, string $subName, int $seed, string $listType): array
    {
        if ($mainName === 'Properties') {
            $isRent = stripos($subName, 'Rent') !== false;
            $base = $isRent
                ? (75000 + (($seed * 15000) % 220000))
                : (8500000 + (($seed * 1250000) % 28000000));
        } elseif ($mainName === 'Home Renovation') {
            $base = 12000 + (($seed * 4500) % 145000);
        } else {
            $base = 8500 + (($seed * 3800) % 180000);
        }

        if ($listType === 'normal') {
            $hasDiscount = ($seed % 3 === 0);
            return [
                'price' => $base,
                'discount_type' => $hasDiscount ? 'percentage' : null,
                'discount_value' => $hasDiscount ? 10 : null,
                'display_badge' => number_format($base) . ' PKR • Stock: 3',
            ];
        }

        $minBid = (int) round($base * 0.72, -2);
        $market = (int) round($base * 1.15, -2);

        return [
            'minimum_bid' => max(1000, $minBid),
            'market_price' => max(2000, $market),
            'display_badge' => 'Min Bid: ' . number_format(max(1000, $minBid)) . ' PKR',
        ];
    }

    private function buildCategoryFeatures(
        string $mainName,
        string $subName,
        string $focusLabel,
        string $brand,
        string $city,
        int $seed
    ): array {
        if ($mainName === 'Properties') {
            return [
                'property_type' => $focusLabel,
                'listing_purpose' => $subName,
                'area_size' => [5, 10, 20][$seed % 3] . ' Marla',
                'bedrooms' => (string) (2 + ($seed % 4)),
                'bathrooms' => (string) (2 + ($seed % 4)),
                'condition' => 'Brand New / Ready',
                'developer' => $brand,
                'location_hub' => $city,
            ];
        }

        return [
            'brand' => $brand,
            'category_group' => $subName,
            'specification' => $focusLabel,
            'condition' => 'Brand New',
            'warranty' => ($seed % 2 === 0) ? '1 Year Official Warranty' : '6 Months Quality Guarantee',
            'origin' => ($seed % 3 === 0) ? 'Imported Grade A' : 'Pakistan Standard Certified',
            'dispatch_city' => $city,
            'delivery' => 'Nationwide Delivery Available',
        ];
    }

    private function buildDescription(
        string $title,
        string $mainName,
        string $subName,
        string $focusLabel,
        string $brand,
        array $loc,
        string $listType,
        array $features
    ): string {
        $modeNote = $listType === 'normal'
            ? 'Available for immediate checkout with 3 units ready in stock for fast dispatch.'
            : 'Open for competitive bidding for 7 days. Highest verified bidder wins at auction close.';

        $itemsHtml = '';
        foreach ($features as $k => $v) {
            $label = ucwords(str_replace('_', ' ', $k));
            $itemsHtml .= "<li><strong>{$label}:</strong> {$v}</li>";
        }

        return "<p><strong>{$title}</strong> is sourced under <strong>{$mainName} &rarr; {$subName}</strong> ({$focusLabel}) by <strong>{$brand}</strong> in {$loc['area']}, {$loc['city']}.</p>"
            . "<p>{$modeNote}</p>"
            . "<ul>{$itemsHtml}</ul>"
            . "<p>Inspected for quality assurance and backed by XpertBuilds marketplace support.</p>";
    }

    private function generateUniqueProductImage(
        string $outputPath,
        string $mainName,
        string $subName,
        string $title,
        string $listType,
        string $priceBadge,
        string $city,
        int $seed
    ): void {
        $width = 800;
        $height = 600;
        $img = imagecreatetruecolor($width, $height);
        imagealphablending($img, true);

        $paletteSet = self::PALETTES[$mainName] ?? self::PALETTES['Home Builder'];
        $pal = $paletteSet[$seed % count($paletteSet)];

        // Smooth vertical gradient background
        $r1 = max(10, min(245, $pal['bg'][0] + (($seed * 5) % 24) - 12));
        $g1 = max(10, min(245, $pal['bg'][1] + (($seed * 7) % 24) - 12));
        $b1 = max(10, min(245, $pal['bg'][2] + (($seed * 11) % 24) - 12));
        for ($y = 0; $y < $height; $y++) {
            $ratio = $y / $height;
            $r = (int) ($r1 * (1 - $ratio * 0.45));
            $g = (int) ($g1 * (1 - $ratio * 0.45));
            $b = (int) ($b1 * (1 - $ratio * 0.35));
            $lineColor = imagecolorallocate($img, $r, $g, $b);
            imageline($img, 0, $y, $width, $y, $lineColor);
        }

        $accent = imagecolorallocate($img, $pal['accent'][0], $pal['accent'][1], $pal['accent'][2]);
        $pillBg = imagecolorallocate($img, $pal['pill'][0], $pal['pill'][1], $pal['pill'][2]);
        $white = imagecolorallocate($img, 255, 255, 255);
        $muted = imagecolorallocate($img, 203, 213, 225);
        $cardOverlay = imagecolorallocatealpha($img, 255, 255, 255, 114);
        $shapeOverlay = imagecolorallocatealpha($img, $pal['accent'][0], $pal['accent'][1], $pal['accent'][2], 95);

        // Unique geometric motif per product index
        $cx = 560 + (($seed * 37) % 180);
        $cy = 120 + (($seed * 53) % 240);
        imagefilledellipse($img, $cx, $cy, 240 + ($seed % 60), 240 + ($seed % 60), $shapeOverlay);
        imagefilledellipse($img, $cx - 110, $cy + 140, 150, 150, $cardOverlay);

        // Top left accent bar
        imagefilledrectangle($img, 48, 48, 56, 552, $accent);

        $fontBold = 'C:/Windows/Fonts/segoeuib.ttf';
        $fontReg = 'C:/Windows/Fonts/segoeui.ttf';
        if (! file_exists($fontBold)) {
            $fontBold = 'C:/Windows/Fonts/arialbd.ttf';
            $fontReg = 'C:/Windows/Fonts/arial.ttf';
        }

        // Top badge pill
        $badgeText = $listType === 'auction' ? 'AUCTION  •  ENDS IN 7 DAYS' : 'NORMAL LISTING  •  3 IN STOCK';
        imagefilledrectangle($img, 82, 54, 430, 96, $pillBg);
        imagettftext($img, 14, 0, 100, 82, $white, $fontBold, $badgeText);

        // Category breadcrumb
        imagettftext($img, 16, 0, 82, 145, $muted, $fontReg, strtoupper($mainName . '  /  ' . $subName));

        // Wrapped product title
        $wrapped = wordwrap($title, 28, "\n", true);
        $lines = array_slice(explode("\n", $wrapped), 0, 4);
        $yPos = 215;
        foreach ($lines as $line) {
            imagettftext($img, 28, 0, 82, $yPos, $white, $fontBold, $line);
            $yPos += 46;
        }

        // Bottom info strip
        imagefilledrectangle($img, 82, 445, 740, 535, $cardOverlay);
        imagettftext($img, 20, 0, 106, 488, $white, $fontBold, $priceBadge);
        imagettftext($img, 14, 0, 106, 518, $muted, $fontReg, "XpertBuilds Verified  •  {$city}, Pakistan  •  Item #{$seed}");

        imagewebp($img, $outputPath, 88);
        imagedestroy($img);
    }
}

