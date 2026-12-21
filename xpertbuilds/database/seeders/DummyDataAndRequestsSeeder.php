<?php

namespace Database\Seeders;

use App\Models\Bid;
use App\Models\Blog;
use App\Models\BuyerRequest;
use App\Models\BuyerRequestOffer;
use App\Models\Category;
use App\Models\Listing;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class DummyDataAndRequestsSeeder extends Seeder
{
    public function run(): void
    {
        $userIds = User::query()->pluck('id')->all();
        if (empty($userIds)) {
            $this->command?->error('No users found.');
            return;
        }

        $this->seedBuyerRequestsAndOffers($userIds);
        $this->seedBlogs($userIds);
        $this->seedSampleBids($userIds);
        $this->seedSampleOrders($userIds);
    }

    private function seedBuyerRequestsAndOffers(array $userIds): void
    {
        $requests = [
            [
                'title' => 'Need 200 Bags of Maple Leaf OPC Cement in DHA Phase 6',
                'description' => 'Looking for fresh stock Grade 53 OPC cement delivered to DHA Phase 6, Lahore within 48 hours. Unloading support preferred.',
                'category_name' => 'Home Builder',
                'city' => 'Lahore',
                'state' => 'Punjab',
                'budget' => 275000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => 'Modular Kitchen Cabinets & Quartz Countertop Renovation',
                'description' => 'Complete L-shaped 12x10 ft kitchen cabinet installation in UV high-gloss sheet with Carrara white quartz countertop.',
                'category_name' => 'Home Renovation',
                'city' => 'Karachi',
                'state' => 'Sindh',
                'budget' => 650000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => '10 Marla Grey Structure Contractor Needed in Bahria Town',
                'description' => 'Seeking experienced grey structure contractor with material or labor-only quote for a 10 Marla double-story house.',
                'category_name' => 'Home Builder',
                'city' => 'Rawalpindi',
                'state' => 'Punjab',
                'budget' => 4500000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => '3 Bedroom Furnished Apartment for Rent in F-10 Markaz',
                'description' => 'Family looking for a clean, modern 3-bed apartment with dedicated parking and backup power near F-10 Markaz, Islamabad.',
                'category_name' => 'Properties',
                'city' => 'Islamabad',
                'state' => 'Islamabad Capital Territory',
                'budget' => 145000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => 'Master Spanish Ceramic Bathroom Tiles (1,200 Sq.Ft)',
                'description' => 'Need matte-finish 24x48 porcelain floor and wall tiles for 3 bathrooms. Looking for wholesale contractor pricing.',
                'category_name' => 'Home Renovation',
                'city' => 'Lahore',
                'state' => 'Punjab',
                'budget' => 380000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => '10 Ton Amreli Grade 60 Deformed Steel Bars (Saria)',
                'description' => 'Requiring 3#, 4#, and 6# Grade 60 steel bars with mill test certificate for commercial plaza slab pouring.',
                'category_name' => 'Home Builder',
                'city' => 'Karachi',
                'state' => 'Sindh',
                'budget' => 2650000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => 'False Ceiling & Warm LED Cove Lighting for Living Room',
                'description' => 'Gypsum board false ceiling with concealed warm LED strip lighting and 18 recessed spot fixtures for 550 sq.ft lounge.',
                'category_name' => 'Home Renovation',
                'city' => 'Islamabad',
                'state' => 'Islamabad Capital Territory',
                'budget' => 185000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => 'PPRC Hot & Cold Plumbing Pipes & Brass Fittings Lot',
                'description' => 'Full plumbing rough-in package for 2-kanal house: PN20 PPRC pipes (25mm, 32mm, 40mm), elbows, tees, and gate valves.',
                'category_name' => 'Home Builder',
                'city' => 'Faisalabad',
                'state' => 'Punjab',
                'budget' => 310000,
                'status' => BuyerRequest::STATUS_FULFILLED,
            ],
            [
                'title' => 'Smart Home Locks & 8-Channel Security Camera Setup',
                'description' => 'Need 4 biometric WiFi smart door locks and 8x 4MP PoE night-vision cameras with 2TB NVR installation.',
                'category_name' => 'Home Renovation',
                'city' => 'Lahore',
                'state' => 'Punjab',
                'budget' => 240000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => '5 Marla Commercial Plot or Shop in Model Town',
                'description' => 'Investor looking for a prime corner commercial shop or 5 Marla plot on main boulevard with clear registry.',
                'category_name' => 'Properties',
                'city' => 'Multan',
                'state' => 'Punjab',
                'budget' => 18500000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
            [
                'title' => 'Termite Control & Basement Waterproofing Treatment',
                'description' => 'Pre-construction anti-termite soil treatment plus elastomeric membrane waterproofing for a 10 Marla basement.',
                'category_name' => 'Home Builder',
                'city' => 'Lahore',
                'state' => 'Punjab',
                'budget' => 125000,
                'status' => BuyerRequest::STATUS_CLOSED,
            ],
            [
                'title' => 'Solid Ash Wood Main Entrance Door & Frame (8x4 ft)',
                'description' => 'Custom CNC-carved solid ash wood double-panel main door with seasoned hardwood chokhat and mortise lock.',
                'category_name' => 'Home Renovation',
                'city' => 'Rawalpindi',
                'state' => 'Punjab',
                'budget' => 195000,
                'status' => BuyerRequest::STATUS_OPEN,
            ],
        ];

        $mainCats = Category::whereNull('parent_id')->whereNull('sub_category_id')->with('subCategories')->get()->keyBy('name');
        $createdRequests = 0;
        $createdOffers = 0;

        foreach ($requests as $idx => $item) {
            $slug = Str::slug($item['title']);
            $mainCat = $mainCats->get($item['category_name']) ?? $mainCats->first();
            $subCat = $mainCat?->subCategories?->get($idx % max(1, $mainCat->subCategories->count()));
            $buyerId = $userIds[$idx % count($userIds)];

            $req = BuyerRequest::updateOrCreate(
                ['slug' => $slug],
                [
                    'user_id' => $buyerId,
                    'title' => $item['title'],
                    'description' => $item['description'],
                    'category_id' => $mainCat?->id,
                    'sub_category_id' => $subCat?->id,
                    'location_label' => "{$item['city']}, Pakistan",
                    'country' => 'Pakistan',
                    'state' => $item['state'],
                    'city' => $item['city'],
                    'budget' => $item['budget'],
                    'status' => $item['status'],
                    'closed_at' => $item['status'] === BuyerRequest::STATUS_CLOSED ? now()->subDays(2) : null,
                ]
            );
            $createdRequests++;

            // Seed 1-2 offers per request from other users
            if ($req->offers()->count() === 0 && count($userIds) > 1) {
                $otherUsers = array_values(array_filter($userIds, fn ($id) => (int) $id !== (int) $buyerId));
                for ($o = 0; $o < min(2, count($otherUsers)); $o++) {
                    $sellerId = $otherUsers[($idx + $o) % count($otherUsers)];
                    $offerStatus = ($item['status'] === BuyerRequest::STATUS_FULFILLED && $o === 0)
                        ? BuyerRequestOffer::STATUS_ACCEPTED
                        : BuyerRequestOffer::STATUS_PENDING;

                    $offer = BuyerRequestOffer::create([
                        'buyer_request_id' => $req->id,
                        'seller_id' => $sellerId,
                        'price' => round($item['budget'] * (0.92 + ($o * 0.05)), -2),
                        'message' => $o === 0
                            ? 'Ready stock available with verified quality guarantee and prompt delivery to your site.'
                            : 'We can supply complete materials & installation with 1-year warranty. Let us know when to visit.',
                        'status' => $offerStatus,
                    ]);

                    if ($offerStatus === BuyerRequestOffer::STATUS_ACCEPTED) {
                        $req->update(['accepted_offer_id' => $offer->id]);
                    }
                    $createdOffers++;
                }
            }
        }

        $this->command?->info("Seeded {$createdRequests} buyer requests and {$createdOffers} offers.");
    }

    private function seedBlogs(array $userIds): void
    {
        $blogDir = public_path('assets/images/seeded-blogs');
        if (! File::exists($blogDir)) {
            File::makeDirectory($blogDir, 0755, true);
        }

        $authorId = in_array(8, $userIds, true) ? 8 : $userIds[0];

        $posts = [
            [
                'title' => '2026 Grey Structure Construction Cost Guide in Pakistan',
                'content' => '<p>Planning a 5 Marla, 10 Marla, or 1 Kanal home build? Understanding per-square-foot grey structure rates helps you budget cement, Grade 60 steel, bricks, and labor transparently.</p><h3>Key Cost Drivers</h3><ul><li><strong>Cement & Steel:</strong> Accounts for roughly 38% of grey structure spend.</li><li><strong>Brickwork & Mortar:</strong> First-class Awwal bricks remain the gold standard for thermal insulation.</li><li><strong>MEP Rough-In:</strong> Never compromise on PPRC pipe pressure ratings or fire-retardant electrical conduits.</li></ul><p>Use XpertBuilds Buyer Requests to compare multiple verified contractor quotes before breaking ground.</p>',
                'meta_description' => 'Complete breakdown of 2026 grey structure construction costs, materials, and contractor tips in Pakistan.',
                'bg' => [20, 46, 78],
            ],
            [
                'title' => 'Top 5 Kitchen Remodeling Trends for Modern Pakistani Homes',
                'content' => '<p>Modern kitchens combine durability with clean minimalism. Quartz countertops, soft-close hardware, and handleless matte cabinetry are leading renovation requests in Lahore, Karachi, and Islamabad.</p><ul><li>Moisture-resistant marine ply carcasses</li><li>Under-cabinet warm LED task lighting</li><li>Granite or engineered quartz waterfall islands</li></ul>',
                'meta_description' => 'Discover the top kitchen cabinet, countertop, and lighting trends for home renovations.',
                'bg' => [24, 62, 54],
            ],
            [
                'title' => 'How Online Auctions Help Builders Save on Bulk Materials',
                'content' => '<p>Surplus wholesale lots, machinery, and bathroom fixtures listed via 7-day transparent auctions let contractors and homeowners lock in competitive pricing below retail market rates.</p><p>Set your maximum budget, track live countdown timers, and checkout won lots seamlessly.</p>',
                'meta_description' => 'Learn how construction auctions on XpertBuilds help buyers save on bulk materials and tools.',
                'bg' => [54, 42, 32],
            ],
            [
                'title' => 'Waterproofing & Termite Protection Checklist Before Tiling',
                'content' => '<p>Skipping waterproofing in bathrooms, basements, and rooftops leads to costly seepage repairs later. Always apply two perpendicular coats of elastomeric slurry and perform a 48-hour ponding test before laying tiles.</p>',
                'meta_description' => 'Essential pre-tiling waterproofing and anti-termite checklist for homeowners and contractors.',
                'bg' => [42, 46, 68],
            ],
            [
                'title' => 'Choosing Between PPRC, uPVC, and GI Pipes for Plumbing',
                'content' => '<p>Selecting the right piping system protects water quality and prevents concealed wall leaks. PN20 PPRC pipes are ideal for hot and cold supply lines, while heavy-duty uPVC handles drainage reliably.</p>',
                'meta_description' => 'Compare PPRC, uPVC, and GI plumbing pipes for residential and commercial construction.',
                'bg' => [30, 52, 68],
            ],
            [
                'title' => 'Smart Home Upgrades That Boost Property Resale Value',
                'content' => '<p>Biometric smart locks, PoE security cameras, and smart lighting switches add everyday convenience while making residential properties stand out to modern buyers.</p>',
                'meta_description' => 'Explore high-ROI smart home security and lighting upgrades for modern properties.',
                'bg' => [48, 36, 64],
            ],
        ];

        $fontBold = file_exists('C:/Windows/Fonts/segoeuib.ttf') ? 'C:/Windows/Fonts/segoeuib.ttf' : 'C:/Windows/Fonts/arialbd.ttf';
        $fontReg = file_exists('C:/Windows/Fonts/segoeui.ttf') ? 'C:/Windows/Fonts/segoeui.ttf' : 'C:/Windows/Fonts/arial.ttf';

        foreach ($posts as $idx => $post) {
            $slug = Str::slug($post['title']);
            $relImg = '/assets/images/seeded-blogs/' . $slug . '.webp';
            $absImg = public_path(ltrim($relImg, '/'));

            $img = imagecreatetruecolor(960, 540);
            $cBg = imagecolorallocate($img, $post['bg'][0], $post['bg'][1], $post['bg'][2]);
            imagefill($img, 0, 0, $cBg);
            $accent = imagecolorallocate($img, 59, 130, 246);
            $white = imagecolorallocate($img, 255, 255, 255);
            $muted = imagecolorallocate($img, 203, 213, 225);
            imagefilledrectangle($img, 56, 60, 64, 480, $accent);
            imagettftext($img, 14, 0, 88, 100, $muted, $fontBold, 'XPERTBUILDS JOURNAL  •  GUIDE #' . ($idx + 1));

            $lines = array_slice(explode("\n", wordwrap($post['title'], 32, "\n", true)), 0, 3);
            $y = 190;
            foreach ($lines as $line) {
                imagettftext($img, 30, 0, 88, $y, $white, $fontBold, $line);
                $y += 52;
            }
            imagettftext($img, 15, 0, 88, 455, $muted, $fontReg, 'Properties  •  Home Renovation  •  Home Builder');
            imagewebp($img, $absImg, 88);
            imagedestroy($img);

            Blog::updateOrCreate(
                ['slug' => $slug],
                [
                    'title' => $post['title'],
                    'content' => $post['content'],
                    'image' => $relImg,
                    'user_id' => $authorId,
                    'meta_title' => Str::limit($post['title'] . ' | XpertBuilds', 65, ''),
                    'meta_description' => $post['meta_description'],
                ]
            );
        }

        $this->command?->info('Seeded ' . count($posts) . ' blog articles with unique cover images.');
    }

    private function seedSampleBids(array $userIds): void
    {
        $auctions = Listing::query()
            ->where('list_type', 'auction')
            ->where('status', 'active')
            ->take(8)
            ->get();

        $added = 0;
        foreach ($auctions as $idx => $auction) {
            if ($auction->bids()->count() > 0) {
                continue;
            }
            $base = max(1000, (int) ($auction->minimum_bid ?: 10000));
            $otherUsers = array_values(array_filter($userIds, fn ($id) => (int) $id !== (int) $auction->user_id));
            if (empty($otherUsers)) {
                continue;
            }

            for ($b = 1; $b <= 2; $b++) {
                $bidderId = $otherUsers[($idx + $b) % count($otherUsers)];
                Bid::create([
                    'listing_id' => $auction->id,
                    'user_id' => $bidderId,
                    'bid_amount' => $base + ($b * 1500),
                    'currency' => 'PKR',
                    'bid_source' => 'web',
                ]);
                $added++;
            }
        }

        $this->command?->info("Seeded {$added} sample bids on active auctions.");
    }

    private function seedSampleOrders(array $userIds): void
    {
        if (Order::count() >= 5) {
            return;
        }

        $normals = Listing::query()
            ->where('list_type', 'normal')
            ->where('status', 'active')
            ->where('price', '>', 0)
            ->take(3)
            ->get();

        if ($normals->isEmpty()) {
            return;
        }

        $statuses = ['pending', 'processing', 'completed'];
        foreach ($normals as $idx => $listing) {
            $buyer = User::find($userIds[$idx % count($userIds)]);
            $price = (float) $listing->price;

            $order = Order::create([
                'user_id' => $buyer?->id,
                'order_number' => Order::generateOrderNumber(),
                'guest_token' => Str::random(40),
                'billing_name' => $buyer?->name ?? 'Demo Buyer',
                'billing_email' => $buyer?->email ?: 'buyer@xpertbuilds.test',
                'billing_phone' => $buyer?->phone ?: '+923001234567',
                'billing_address_line1' => 'Street 12, DHA Phase 6',
                'billing_city' => 'Lahore',
                'billing_state' => 'Punjab',
                'billing_country' => 'Pakistan',
                'shipping_name' => $buyer?->name ?? 'Demo Buyer',
                'shipping_email' => $buyer?->email ?: 'buyer@xpertbuilds.test',
                'shipping_phone' => $buyer?->phone ?: '+923001234567',
                'shipping_address_line1' => 'Street 12, DHA Phase 6',
                'shipping_city' => 'Lahore',
                'shipping_state' => 'Punjab',
                'shipping_country' => 'Pakistan',
                'subtotal' => $price,
                'tax' => 0,
                'shipping_cost' => 0,
                'total' => $price,
                'payment_method' => $idx % 2 === 0 ? 'cod' : 'bank_transfer',
                'payment_status' => $statuses[$idx] === 'completed' ? 'paid' : 'pending',
                'status' => $statuses[$idx],
            ]);

            $order->items()->create([
                'listing_id' => $listing->id,
                'type' => 'product',
                'quantity' => 1,
                'price' => $price,
                'subtotal' => $price,
            ]);
        }

        $this->command?->info('Seeded 3 sample orders across pending/processing/completed.');
    }
}

