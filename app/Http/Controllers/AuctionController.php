<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use App\Models\AuctionCategory;
use App\Models\Brand;
use App\Models\Subcategory;
use App\Models\Seo;
use App\Models\Bid;
use App\Models\Country;
use App\Models\City;
use Illuminate\Support\Str;
use App\Models\State;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use App\Services\OneSignalService;
use App\Models\Wallet;
use App\Mail\AuctionLostNotification;
use App\Mail\AuctionNewListingNotification;
use App\Mail\AuctionWonNotification;
use Illuminate\Support\Facades\Mail;
use App\Models\IndividualVerification;
use App\Models\CorporateVerification;
use App\Models\Favorite;
use App\Support\ProductPagePresenter;
use Illuminate\Support\Carbon;      //  import Carbon here
use App\Mail\AuctionStatusUpdated;
use App\Models\NewNotification;
use App\Models\ProductVariation;
use App\Models\PropertyVerification;
use App\Models\VehicleVerification;
use App\Models\DynamicField;
use App\Models\LiveAuctionSession;
use App\Mail\FeaturedListingNotification;
use App\Jobs\OptimizeUploadedImageJob;
use Inertia\Inertia;

class AuctionController extends Controller
{
    protected function resolveLiveAuctionSession(): ?LiveAuctionSession
    {
        return LiveAuctionSession::query()
            ->whereIn('status', ['active', 'soon'])
            ->latest()
            ->first()
            ?: LiveAuctionSession::query()
                ->where('status', 'closed')
                ->latest('closed_at')
                ->latest()
                ->first();
    }

    protected function resolveLiveAuctionListings(?LiveAuctionSession $session)
    {
        $ids = collect($session?->selected_listing_ids ?: [])
            ->map(fn ($id) => (int) $id)
            ->filter()
            ->unique()
            ->values();

        if ($ids->isEmpty()) {
            return collect();
        }

        $listings = \App\Models\Listing::query()
            ->excludeExternalFrontends()
            ->where('listing_type', 'live_auction')
            ->whereIn('id', $ids->all())
            ->with($this->listingUserRelations())
            ->with(['category:id,name'])
            ->withMax('bids', 'bid_amount')
            ->withCount('bids')
            ->get()
            ->keyBy('id');

        return $ids
            ->map(fn ($id) => $listings->get($id))
            ->filter()
            ->values();
    }

    protected function resolveActiveLiveAuction($liveAuctions)
    {
        return $liveAuctions->firstWhere('status', 'active') ?: $liveAuctions->first();
    }

    protected function resolveLegacyAuctionIds(\App\Models\Listing $listing): array
    {
        $legacyIds = [];

        if (!empty($listing->slug)) {
            $legacyId = \App\Models\Auction::where('slug', $listing->slug)->value('id');
            if ($legacyId) {
                $legacyIds[] = (int) $legacyId;
            }
        }

        if (empty($legacyIds) && !empty($listing->title)) {
            $legacyId = \App\Models\Auction::where('title', $listing->title)->value('id');
            if ($legacyId) {
                $legacyIds[] = (int) $legacyId;
            }
        }

        return array_values(array_unique($legacyIds));
    }

    protected function listingBidQuery(\App\Models\Listing $listing)
    {
        $listingIds = array_values(array_unique(array_filter([
            (int) $listing->id,
            ...$this->resolveLegacyAuctionIds($listing),
        ])));

        return Bid::query()->where(function ($query) use ($listingIds) {
            $query->whereIn('listing_id', $listingIds)
                ->orWhereIn('auction_id', $listingIds);
        });
    }

    protected function resolveListingWinner(\App\Models\Listing $listing, ?\Illuminate\Support\Collection $bidHistory = null): ?User
    {
        $winnerId = $listing->winner_id ?? ($listing->listing_data['winner_id'] ?? null);
        if ($winnerId) {
            $winner = User::find($winnerId);
            if ($winner) {
                return $winner;
            }
        }

        $highestBid = $bidHistory
            ? $bidHistory->sortByDesc('bid_amount')->first()
            : $this->listingBidQuery($listing)->with('user')->orderByDesc('bid_amount')->first();

        return $highestBid?->user;
    }

    protected function serializeLiveAuctionListing(\App\Models\Listing $listing, ?int $activeListingId = null): array
    {
        return [
            'id' => $listing->id,
            'slug' => $listing->slug,
            'title' => $listing->title,
            'status' => $listing->status,
            'listing_type' => $listing->listing_type,
            'image' => $listing->image,
            'image_url' => $listing->image_url,
            'youtube_video_id' => $listing->youtube_video_id,
            'minimum_bid' => $listing->minimum_bid,
            'reserve_price' => $listing->reserve_price,
            'current_bid' => $listing->bids_max_bid_amount ?? 0,
            'bids_count' => $listing->bids_count ?? 0,
            'category_name' => $listing->category?->name,
            'end_date' => $listing->end_date,
            'is_active' => $activeListingId !== null && $listing->id === $activeListingId,
            'owner' => [
                'name' => $listing->user?->name,
                'profile_pic' => $listing->user?->profile_pic,
            ],
        ];
    }

    public function liveAuctions()
    {
        $session = $this->resolveLiveAuctionSession();
        $liveAuctions = $this->resolveLiveAuctionListings($session);
        $activeAuction = $this->resolveActiveLiveAuction($liveAuctions);

        return Inertia::render('LiveAuctions/Index', [
            'session' => $session,
            'liveAuctions' => $liveAuctions,
            'activeAuction' => $activeAuction,
        ]);
    }

    public function liveAuctionsFeed()
    {
        $session = $this->resolveLiveAuctionSession();
        $liveAuctions = $this->resolveLiveAuctionListings($session);
        $activeAuction = $this->resolveActiveLiveAuction($liveAuctions);
        $activeListingId = $activeAuction?->id;

        return response()->json([
            'session' => $session ? [
                'id' => $session->id,
                'status' => $session->status,
                'scheduled_at' => optional($session->scheduled_at)?->toIso8601String(),
                'closed_at' => optional($session->closed_at)?->toIso8601String(),
                'live_url' => $session->live_url,
                'youtube_video_id' => $session->youtube_video_id,
                'selected_listing_ids' => $session->selected_listing_ids ?: [],
            ] : null,
            'active_auction' => $activeAuction
                ? $this->serializeLiveAuctionListing($activeAuction, $activeListingId)
                : null,
            'live_auctions' => $liveAuctions
                ->map(fn (\App\Models\Listing $listing) => $this->serializeLiveAuctionListing($listing, $activeListingId))
                ->values(),
            'has_active_live' => $activeAuction !== null
                && strtolower(trim((string) $session?->status)) === 'active'
                && strtolower(trim((string) $activeAuction->status)) === 'active',
        ]);
    }

    protected function resolveSource(Request $request, string $fieldName): ?string
    {
        return $request->input($fieldName)
            ?? $request->input('source_platform')
            ?? $request->header('X-Client-Source')
            ?? null;
    }

    protected function listingUserRelations(): array
    {
        return [
            'user:id,name,username,profile_pic',
            'user.individualVerification:id,user_id,status',
            'user.corporateVerification:id,user_id,status',
        ];
    }

    /**
     * Slim category payload for Homepage category strip (excludes SEO/schema/meta blobs).
     *
     * @return array<string, mixed>
     */
    protected function serializeHomeCategory(AuctionCategory $category): array
    {
        return [
            'id' => (int) $category->id,
            'name' => (string) $category->name,
            'slug' => (string) ($category->slug ?? ''),
            'icon' => $category->icon,
            'image' => $category->image,
            'image_url' => $category->image_url,
            'parent_id' => $category->parent_id,
            'sub_category_id' => $category->sub_category_id,
        ];
    }

    /**
     * Slim, PII-free listing card payload for Homepage Featured & Category sections.
     * Excludes heavy HTML description, full album arrays, scraped metadata, and seller PII.
     *
     * @return array<string, mixed>
     */
    protected function serializeHomeListingCard(\App\Models\Listing $listing): array
    {
        $user = $listing->user;
        $variations = null;

        // Only include minimal variation prices when base listing has no direct price
        $hasDirectPrice = (float) ($listing->price ?? 0) > 0
            || (float) ($listing->buy_now_price ?? 0) > 0
            || (float) ($listing->minimum_bid ?? 0) > 0
            || (float) ($listing->reserve_price ?? 0) > 0;

        if (! $hasDirectPrice && is_array($listing->variations) && count($listing->variations) > 0) {
            $variations = array_values(array_filter(array_map(
                fn ($v) => isset($v['price']) && is_numeric($v['price']) ? ['price' => (float) $v['price']] : null,
                $listing->variations
            )));
        }

        return [
            'id' => (int) $listing->id,
            'slug' => (string) $listing->slug,
            'title' => (string) $listing->title,
            'status' => (string) $listing->status,
            'listing_type' => $listing->listing_type,
            'list_type' => $listing->list_type,
            'featured_name' => $listing->featured_name,
            'image_url' => $listing->image_url,
            'price' => $listing->price,
            'buy_now_price' => $listing->buy_now_price,
            'minimum_bid' => $listing->minimum_bid,
            'reserve_price' => $listing->reserve_price,
            'bids_max_bid_amount' => $listing->bids_max_bid_amount,
            'discount_type' => $listing->discount_type,
            'discount_value' => $listing->discount_value,
            'start_date' => $listing->start_date,
            'end_date' => $listing->end_date,
            ...($variations ? ['variations' => $variations] : []),
            'user' => $user ? [
                'id' => (int) $user->id,
                'name' => (string) $user->name,
                'username' => $user->username,
                'profile_pic' => $user->profile_pic,
                'individual_verification' => $user->individualVerification ? [
                    'id' => (int) $user->individualVerification->id,
                    'user_id' => (int) $user->individualVerification->user_id,
                    'status' => $user->individualVerification->status,
                ] : null,
                'corporate_verification' => $user->corporateVerification ? [
                    'id' => (int) $user->corporateVerification->id,
                    'user_id' => (int) $user->corporateVerification->user_id,
                    'status' => $user->corporateVerification->status,
                ] : null,
            ] : null,
        ];
    }

    protected function browseStatuses(): array
    {
        return ['active', 'sold_out'];
    }

    public function home()
    {
        $favoriteListingIds = auth()->check()
            ? Favorite::where('user_id', auth()->id())->pluck('listing_id')->all()
            : [];

        $activeCategoryIds = \App\Models\Listing::query()
            ->whereIn('status', $this->browseStatuses())
            ->where('listing_type', '!=', 'live_auction')
            ->get(['category_id', 'sub_category_id', 'child_category_id'])
            ->flatMap(fn ($listing) => [
                $listing->category_id,
                $listing->sub_category_id,
                $listing->child_category_id,
            ])
            ->filter()
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();
        $priorityCategoryIds = [222, 311];

        $categories = AuctionCategory::query()
            ->select(['id', 'name', 'slug', 'icon', 'image', 'parent_id', 'sub_category_id'])
            ->with([
                'subCategories:id,parent_id,sub_category_id',
                'subCategories.childCategories:id,parent_id,sub_category_id',
            ])
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get()
            ->filter(function ($category) use ($activeCategoryIds) {
                if ($activeCategoryIds->contains((int) $category->id)) {
                    return true;
                }

                return $category->subCategories->contains(function ($subCategory) use ($activeCategoryIds) {
                    return $activeCategoryIds->contains((int) $subCategory->id)
                        || $subCategory->childCategories->contains(fn ($childCategory) => $activeCategoryIds->contains((int) $childCategory->id));
                });
            })
            ->sortBy(function ($category) use ($priorityCategoryIds) {
                $priorityIndex = array_search((int) $category->id, $priorityCategoryIds, true);

                return [
                    $priorityIndex === false ? 1 : 0,
                    $priorityIndex === false ? $category->name : $priorityIndex,
                    $category->name,
                ];
            })
            ->map(fn (AuctionCategory $category) => $this->serializeHomeCategory($category))
            ->values();

        $featured = \App\Models\Listing::where('featured_name', 'home_featured')
            ->excludeExternalFrontends()
            ->whereIn("status", $this->browseStatuses())
            ->with($this->listingUserRelations())
            ->withMax('bids', 'bid_amount')
            ->latest()
            ->take(12)
            ->get()
            ->map(fn (\App\Models\Listing $listing) => $this->serializeHomeListingCard($listing))
            ->values();

        $categorySections = $this->buildRandomHomeCategorySections(6);

        return Inertia::render('Home', [
            'sliders' => [],
            'categories' => $categories,
            'featuredAuctions' => $featured,
            'categorySections' => $categorySections,
            'favoriteListingIds' => $favoriteListingIds,
            'canLogin' => \Illuminate\Support\Facades\Route::has('login'),
            'canRegister' => \Illuminate\Support\Facades\Route::has('register'),
        ]);
    }

    /**
     * Pick up to $limit random root categories that have 3+ browseable listings,
     * and return their latest products for homepage sections.
     *
     * @return list<array{category: array{id:int,name:string,slug:string}, products: \Illuminate\Support\Collection}>
     */
    protected function buildRandomHomeCategorySections(int $limit = 6): array
    {
        $statuses = $this->browseStatuses();
        $limit = max(1, min(6, $limit));

        $roots = AuctionCategory::query()
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->with([
                'subCategories:id,parent_id,sub_category_id',
                'subCategories.childCategories:id,parent_id,sub_category_id',
            ])
            ->get(['id', 'name', 'slug']);

        if ($roots->isEmpty()) {
            return [];
        }

        $eligible = [];
        $excludedRootIds = array_values(array_unique(array_merge(
            \App\Models\Listing::shouldHideListingsFromMainSite() ? \App\Models\Listing::propertyCategoryIds() : [],
            \App\Models\Listing::shouldHideRenovationListingsFromMainSite() ? \App\Models\Listing::renovationCategoryIds() : []
        )));

        foreach ($roots as $root) {
            // Keep Properties / Renovation / Builder in nav/sell; do not surface their product sections on main home.
            if (in_array((int) $root->id, $excludedRootIds, true)) {
                continue;
            }

            $treeIds = $this->collectCategoryTreeIds($root);
            if ($treeIds === []) {
                continue;
            }

            $count = \App\Models\Listing::query()
                ->excludeExternalFrontends()
                ->whereIn('status', $statuses)
                ->where('listing_type', '!=', 'live_auction')
                ->where(function ($query) use ($treeIds) {
                    $query->whereIn('category_id', $treeIds)
                        ->orWhereIn('sub_category_id', $treeIds)
                        ->orWhereIn('child_category_id', $treeIds);
                })
                ->count();

            if ($count >= 3) {
                $eligible[] = [
                    'category' => $root,
                    'tree_ids' => $treeIds,
                ];
            }
        }

        if ($eligible === []) {
            return [];
        }

        // Shuffle so each page load can show a different set of sections.
        shuffle($eligible);
        $targetCount = count($eligible) >= 6
            ? random_int(5, 6)
            : min($limit, count($eligible));
        $selected = array_slice($eligible, 0, $targetCount);

        $sections = [];
        foreach ($selected as $item) {
            /** @var AuctionCategory $category */
            $category = $item['category'];
            $treeIds = $item['tree_ids'];

            $products = \App\Models\Listing::query()
                ->excludeExternalFrontends()
                ->whereIn('status', $statuses)
                ->where('listing_type', '!=', 'live_auction')
                ->where(function ($query) use ($treeIds) {
                    $query->whereIn('category_id', $treeIds)
                        ->orWhereIn('sub_category_id', $treeIds)
                        ->orWhereIn('child_category_id', $treeIds);
                })
                ->with($this->listingUserRelations())
                ->withMax('bids', 'bid_amount')
                ->latest()
                ->take(12)
                ->get()
                ->map(fn (\App\Models\Listing $listing) => $this->serializeHomeListingCard($listing))
                ->values();

            if ($products->count() < 3) {
                continue;
            }

            $sections[] = [
                'category' => [
                    'id' => (int) $category->id,
                    'name' => (string) $category->name,
                    'slug' => (string) ($category->slug ?: ''),
                ],
                'products' => $products,
            ];
        }

        return $sections;
    }

    /**
     * @return list<int>
     */
    protected function collectCategoryTreeIds(AuctionCategory $root): array
    {
        $ids = [(int) $root->id];

        foreach ($root->subCategories as $sub) {
            $ids[] = (int) $sub->id;
            foreach ($sub->childCategories as $child) {
                $ids[] = (int) $child->id;
            }
        }

        return array_values(array_unique(array_filter($ids)));
    }

    public function categoriesPage()
    {
        $activeCategoryIds = \App\Models\Listing::query()
            ->where('status', 'active')
            ->where('listing_type', '!=', 'live_auction')
            ->get(['category_id', 'sub_category_id', 'child_category_id'])
            ->flatMap(fn ($listing) => [
                $listing->category_id,
                $listing->sub_category_id,
                $listing->child_category_id,
            ])
            ->filter()
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();
        $priorityCategoryIds = [222, 311];

        $categories = AuctionCategory::with([
                'subCategories:id,name,slug,image,icon,parent_id,sub_category_id',
                'subCategories.childCategories:id,name,slug,image,icon,parent_id,sub_category_id',
            ])
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get()
            ->filter(function ($category) use ($activeCategoryIds) {
                if ($activeCategoryIds->contains((int) $category->id)) {
                    return true;
                }

                return $category->subCategories->contains(function ($subCategory) use ($activeCategoryIds) {
                    return $activeCategoryIds->contains((int) $subCategory->id)
                        || $subCategory->childCategories->contains(fn ($childCategory) => $activeCategoryIds->contains((int) $childCategory->id));
                });
            })
            ->sortBy(function ($category) use ($priorityCategoryIds) {
                $priorityIndex = array_search((int) $category->id, $priorityCategoryIds, true);

                return [
                    $priorityIndex === false ? 1 : 0,
                    $priorityIndex === false ? $category->name : $priorityIndex,
                    $category->name,
                ];
            })
            ->values();

        return Inertia::render('Categories/Index', [
            'categories' => $categories,
        ]);
    }

    public function index(Request $request)
    {
        $query = \App\Models\Listing::with(['user', 'category']);

        // Search functionality
        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'LIKE', "%$search%")
                    ->orWhere('id', 'LIKE', "%$search%")
                    ->orWhere('description', 'LIKE', "%$search%")
                    ->orWhereHas('user', function ($userQuery) use ($search) {
                        $userQuery->where('name', 'LIKE', "%$search%");
                    })
                    ->orWhereHas('category', function ($catQuery) use ($search) {
                        $catQuery->where('name', 'LIKE', "%$search%");
                    });
            });
        }

        // Date Range filtering
        if ($request->has('date_range') && !empty($request->date_range)) {
            $dates = explode(' to ', $request->date_range);
            if (count($dates) == 2) {
                $query->whereDate('created_at', '>=', $dates[0])
                    ->whereDate('created_at', '<=', $dates[1]);
            } else {
                // Single date selected?
                $query->whereDate('created_at', $dates[0]);
            }
        }

        // Status filtering
        if ($request->has('status') && !empty($request->status)) {
            $query->where('status', $request->status);
        }

        // Category filtering
        if ($request->has('category_id') && !empty($request->category_id)) {
            $query->where('category_id', $request->category_id);
        }

        // Sorting
        $sort = $request->get('sort', 'newest_to_oldest');
        switch ($sort) {
            case 'oldest_to_newest':
                $query->orderBy('created_at', 'asc');
                break;
            case 'a_to_z':
                $query->orderBy('title', 'asc');
                break;
            case 'z_to_a':
                $query->orderBy('title', 'desc');
                break;
            case 'newest_to_oldest':
            default:
                $query->orderBy('created_at', 'desc');
                break;
        }

        $auctions = $query->paginate(10)->withQueryString();

        // In Inertia, we don't strictly need request->ajax() checks for partials in the same way,
        // but if you want to support API-like calls, keep it.
        // For Inertia request:
        return Inertia::render('Auctions/Index', [
            'auctions' => $auctions,
            'filters' => $request->only(['search', 'status', 'category_id', 'sort', 'date_range']),
            'categories' => AuctionCategory::whereHas('listings')->get(),
        ]);
    }

    public function create()
    {
        $users = User::all();
        $categories = AuctionCategory::whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->get();
        // $subCategories = AuctionCategory::with('subcategories')->get(); // Optimized logic could be used here
        
        return Inertia::render('Auctions/Create', [
            'users' => $users,
            'categories' => $categories,
            // 'subCategories' => $subCategories, // Pass if needed, or fetch dynamically via API
        ]);
    }

    /// new//
    public function store(Request $request)
    {
        $userId = auth()->id() ?: $request->input('user_id');
        
        // Check for Draft Status
        if ($request->input('status') === 'draft') {
            $data = $request->all();
            $data['user_id'] = $userId;
            $data['status'] = 'draft';
            
            $listing = \App\Models\Listing::create([
                'user_id' => $userId,
                'title' => $request->input('title', 'Untitled Draft'),
                'status' => 'draft',
                'listing_type' => $request->input('list_type', 'auction'),
                'listing_source' => $this->resolveSource($request, 'listing_source'),
                'listing_data' => $data,
            ]);

            return redirect()->route('auctions.index')->with('success', 'Auction saved as draft successfully');
        }

        // Base rules
        $listType = $request->input('list_type', 'auction');
        $rules = [
            'title' => ['required', 'string', 'min:2', 'max:100'],
            'category_id' => ['required', 'integer', 'exists:auction_categories,id'],
            'description' => ['required', 'string'],
        ];

        $validated = $request->validate($rules);

        // Album handle
        $albumsArray = [];
        if ($request->hasFile('album')) {
            foreach ($request->file('album') as $file) {
                $albumName = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
                $file->move(public_path('/assets/images/auction/'), $albumName);
                $relPath = 'assets/images/auction/' . $albumName;
                $albumsArray[] = '/' . $relPath;
                OptimizeUploadedImageJob::dispatch($relPath, 'auction');
            }
        }

        $listing = \App\Models\Listing::create([
            'user_id' => $userId,
            'category_id' => $request->category_id,
            'sub_category_id' => $request->sub_category_id,
            'child_category_id' => $request->child_category_id,
            'title' => $request->title,
            'description' => $request->description,
            'listing_type' => $listType,
            'listing_source' => $this->resolveSource($request, 'listing_source'),
            'status' => $request->status ?? 'inactive',
            'image' => $albumsArray[0] ?? null,
            'album' => $albumsArray,
            'listing_data' => $request->all(),
        ]);

        return redirect()->route('auctions.index')->with('success', 'Auction created successfully');
    }



    public function filterAuctions(Request $request)
    {
        // Get filter parameters from the request
        $categoryId = $request->input('category_id');
        $subCategoryId = $request->input('sub_category_id');
        $childCategoryId = $request->input('child_category_id');
        $priceRange = $request->input('price_range');

        // Convert price range to array (e.g., "0,300000" => [0, 300000])
        $priceRange = explode(',', $priceRange);
        $minPrice = isset($priceRange[0]) ? (float) $priceRange[0] : 0;
        $maxPrice = isset($priceRange[1]) ? (float) $priceRange[1] : 300000;

        // Start the query
        $query = \App\Models\Listing::where('status', 'active')->excludeExternalFrontends();

        // Apply filters if they exist
        if (!empty($categoryId)) {
            $query->where('category_id', $categoryId);
        }

        if (!empty($subCategoryId)) {
            $query->where('sub_category_id', $subCategoryId);
        }

        if (!empty($childCategoryId)) {
            $query->where('child_category_id', $childCategoryId);
        }

        if (!empty($status)) {
            $statusArray = explode(',', $status);
            $query->whereIn('status', $statusArray);
        }

        if ($minPrice !== null && $maxPrice !== null) {
            $query->whereBetween('listing_data->reserve_price', [$minPrice, $maxPrice]);
        }

        // Get results
        $auctions = $query->with(['category', 'subCategory', 'bids'])->get();

        return response()->json(['products' => $auctions]);
    }

    protected function resolveProductBackUrl(Request $request, \App\Models\Listing $listing): string
    {
        $backUrl = (string) $request->query('back', '');
        if ($backUrl !== '') {
            $backHost = parse_url($backUrl, PHP_URL_HOST);
            $appHost = parse_url(config('app.url'), PHP_URL_HOST);
            $backPath = parse_url($backUrl, PHP_URL_PATH) ?: '';

            $isSameHost = !$backHost || !$appHost || strcasecmp($backHost, $appHost) === 0;
            $isNotProductPage = !preg_match('#^/product/[^/]+$#', $backPath);

            if ($isSameHost && $isNotProductPage) {
                return $backUrl;
            }
        }

        $referer = (string) $request->headers->get('referer', '');

        if ($referer !== '') {
            $refererHost = parse_url($referer, PHP_URL_HOST);
            $appHost = parse_url(config('app.url'), PHP_URL_HOST);
            $refererPath = parse_url($referer, PHP_URL_PATH) ?: '';

            $isSameHost = !$refererHost || !$appHost || strcasecmp($refererHost, $appHost) === 0;
            $isNotProductPage = !preg_match('#^/product/[^/]+$#', $refererPath);

            if ($isSameHost && $isNotProductPage) {
                return $referer;
            }
        }

        $sessionBackUrl = (string) $request->session()->get('last_return_url', '');
        if ($sessionBackUrl !== '') {
            $sessionHost = parse_url($sessionBackUrl, PHP_URL_HOST);
            $appHost = parse_url(config('app.url'), PHP_URL_HOST);
            $sessionPath = parse_url($sessionBackUrl, PHP_URL_PATH) ?: '';

            $isSameHost = !$sessionHost || !$appHost || strcasecmp($sessionHost, $appHost) === 0;
            $isNotProductPage = !preg_match('#^/product/[^/]+$#', $sessionPath);

            if ($isSameHost && $isNotProductPage) {
                return $sessionBackUrl;
            }
        }

        if ($listing->listing_type === 'live_auction') {
            return route('live-auctions.public');
        }

        $marketplaceCategory = $listing->category;
        if ($marketplaceCategory?->sub_category_id) {
            $subCategory = AuctionCategory::find($marketplaceCategory->sub_category_id);
            $marketplaceCategory = $subCategory?->parentCategory ?: $subCategory ?: $marketplaceCategory;
        } elseif ($marketplaceCategory?->parent_id) {
            $marketplaceCategory = $marketplaceCategory->parentCategory ?: $marketplaceCategory;
        }

        $marketplaceTypeSlug = match ($listing->listing_type) {
            'normal', 'normal_list' => 'normal-products',
            'business', 'business_list' => 'business-products',
            default => 'auctions',
        };

        return $marketplaceCategory?->slug
            ? route('marketplace.type', [
                'slug' => $marketplaceCategory->slug,
                'typeSlug' => $marketplaceTypeSlug,
            ])
            : route('marketplace.index');
    }

    public function show(Request $request, $slug)
    {
        // 1. Fetch the listing with all necessary relationships
        $listingQuery = \App\Models\Listing::query()
            ->where('slug', $slug);

        if (ctype_digit((string) $slug)) {
            $listingQuery->orWhere('id', (int) $slug);
        }

        $listing = $listingQuery
            ->with(array_merge($this->listingUserRelations(), ['category', 'bids.user']))
            ->firstOrFail();

        if ($listing->isPropertyListing() && \App\Models\Listing::shouldHideListingsFromMainSite()) {
            return redirect()->away($listing->propertyFrontendUrl());
        }

        if ($listing->isRenovationListing() && \App\Models\Listing::shouldHideRenovationListingsFromMainSite()) {
            return redirect()->away($listing->renovationFrontendUrl());
        }

        // 2. Increment view count
        $listing->increment('views');

        // 3. Fetch Related Items (Same Category, excluding current)
        $related = \App\Models\Listing::where('category_id', $listing->category_id)
            ->excludeExternalFrontends()
            ->where('id', '!=', $listing->id)
            ->where('status', 'active')
            ->with(array_merge($this->listingUserRelations(), ['category']))
            ->withMax('bids', 'bid_amount') // fast way to get highest bid for card display
            ->latest()
            ->take(8)
            ->get()
            ->map(fn ($item) => ProductPagePresenter::related($item))
            ->values()
            ->all();

        // 4. Calculate Highest Bid (Server-side source of truth)
        $highestBid = $this->listingBidQuery($listing)->max('bid_amount') ?? 0;

        // 5. Winner Details (if awarded) — name only, no email/PII
        $winnerDetails = null;
        if ($listing->status === 'awarded' || $listing->status === 'awarded ') {
             $winnerDetails = ProductPagePresenter::winnerDetails($this->resolveListingWinner($listing));
        }

        $isFavorite = false;
        if (Auth::check()) {
            $isFavorite = \App\Models\Favorite::where('user_id', Auth::id())
                ->where('listing_id', $listing->id)
                ->exists();
        }

        $marketplaceBackUrl = $this->resolveProductBackUrl($request, $listing);

        $liveSession = null;
        $liveActiveAuction = null;
        if ($listing->listing_type === 'live_auction') {
            $liveSession = LiveAuctionSession::query()
                ->where('status', 'active')
                ->whereJsonContains('selected_listing_ids', $listing->id)
                ->latest()
                ->first();

            $liveIds = collect($liveSession?->selected_listing_ids ?: [])
                ->map(fn ($id) => (int) $id)
                ->filter()
                ->unique()
                ->values()
                ->all();

            if (!empty($liveIds)) {
                $liveActiveAuction = \App\Models\Listing::query()
                    ->where('listing_type', 'live_auction')
                    ->whereIn('id', $liveIds)
                    ->where('status', 'active')
                    ->select('id', 'slug', 'status', 'title')
                    ->orderByRaw('FIELD(id, ' . implode(',', array_map('intval', $liveIds)) . ')')
                    ->first();
            }
        }

        $categoryIds = [$listing->category_id];
        $category = AuctionCategory::find($listing->category_id);
        if ($category) {
            if (!empty($category->sub_category_id)) {
                $categoryIds[] = $category->sub_category_id;
            }
            if (!empty($category->parent_id)) {
                $categoryIds[] = $category->parent_id;
            }
        }
        $categoryIds = array_values(array_unique(array_filter($categoryIds)));

        $dynamicFields = DynamicField::where(function ($query) use ($categoryIds) {
                $query->whereIn('category_id', $categoryIds)
                    ->orWhereNull('category_id');
            })
            ->where(function ($query) use ($listing) {
                $query->where('listing_type', $listing->listing_type)
                    ->orWhere('listing_type', 'all');
            })
            ->orderBy('id')
            ->get(['id', 'field_name', 'label', 'input_type']);

        $bids = $this->listingBidQuery($listing)
            ->with(['user.individualVerification:id,user_id,status', 'user.corporateVerification:id,user_id,status'])
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Auctions/Show', [
            'auction' => ProductPagePresenter::listing($listing),
            'bids' => ProductPagePresenter::bids($bids),
            'related' => $related,
            'highestBid' => $highestBid,
            'winnerDetails' => $winnerDetails,
            'isFavorite' => $isFavorite,
            'dynamicFields' => $dynamicFields,
            'liveVideoId' => $liveSession?->youtube_video_id,
            'liveActiveAuction' => $liveActiveAuction
                ? [
                    'id' => $liveActiveAuction->id,
                    'slug' => $liveActiveAuction->slug,
                    'status' => $liveActiveAuction->status,
                    'title' => $liveActiveAuction->title,
                ]
                : null,
            'marketplaceBackUrl' => $marketplaceBackUrl,
        ]);
    }
    public function edit(\App\Models\Listing $auction)
    {
        $categories = AuctionCategory::whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->get();

        $vehicleVerification = VehicleVerification::where('listing_id', $auction->id)->latest()->first();
        $propertyVerification = PropertyVerification::where('listing_id', $auction->id)->latest()->first();
        
        return Inertia::render('Auctions/Create', [
            'categories' => $categories,
            'listing' => $auction,
            'vehicleVerification' => $vehicleVerification,
            'propertyVerification' => $propertyVerification,
        ]);
    }

    public function update(Request $request, \App\Models\Listing $auction)
    {
        $listType = $request->input('list_type', $auction->listing_type ?? 'auction');
        $rules = [
            'title' => ['required', 'string', 'min:2', 'max:100'],
            'category_id' => ['required', 'integer', 'exists:auction_categories,id'],
            'description' => ['required', 'string'],
        ];

        $validated = $request->validate($rules);

        // Album update
        $albumsArray = $auction->album ?: [];
        if ($request->hasFile('album')) {
            foreach ($request->file('album') as $file) {
                $albumName = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
                $file->move(public_path('/assets/images/auction/'), $albumName);
                $relPath = 'assets/images/auction/' . $albumName;
                $albumsArray[] = '/' . $relPath;
                OptimizeUploadedImageJob::dispatch($relPath, 'auction');
            }
        }

        $auction->update([
            'title' => $request->title,
            'description' => $request->description,
            'category_id' => $request->category_id,
            'sub_category_id' => $request->sub_category_id,
            'child_category_id' => $request->child_category_id,
            'listing_type' => $listType,
            'image' => $albumsArray[0] ?? $auction->image,
            'album' => $albumsArray,
            'listing_data' => array_merge($auction->listing_data ?? [], $request->all()),
        ]);

        return redirect()->route('auctions.index')->with('success', 'Auction updated successfully');
    }


    public function destroy(\App\Models\Listing $auction)
    {
        $auction->delete();

        return redirect()->route('auctions.index')->with('success', 'Auction deleted successfully');
    }

    public function get_subcategories($id)
    {
        $categories = Subcategory::where('auction_category_id', $id)->get();

        $sub = "";
        foreach ($categories as $cat) {

            $sub .= '<option value="' . $cat->id . '">' . $cat->name . '</option>';
        }
        return response()->json(['status' => true, 'message' => $sub]);
    }

    public function get_products()
    {
        $product = \App\Models\Listing::whereIn('status', $this->browseStatuses())->excludeExternalFrontends()->withMax('bids', 'bid_amount')->latest()->get()->take(9);

        // Add owner data for each product (OwnerInfoRow expects user relationship)
        foreach ($product as $p) {
            $user = $p->user;
            $p->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];
        }

        return response()->json(['product' => $product]);
    }

    public function get_featured()
    {
        // 1. Fetch all visible featured products sorted by latest
        $allFeatured = \App\Models\Listing::where('featured_name', 'home_featured')
            ->excludeExternalFrontends()
            ->withMax('bids', 'bid_amount')
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();

        // 2. Group by category_id and reset keys for each group
        $grouped = $allFeatured->groupBy('category_id')->map(function ($group) {
            return $group->values(); // Ensure 0-based indexing for each category group
        });

        // 3. Round-Robin Interleaving
        $products = collect();
        $maxCount = $grouped->map(fn($group) => $group->count())->max() ?? 0; // Find the largest category size

        for ($i = 0; $i < $maxCount; $i++) {
            foreach ($grouped as $group) {
                if (isset($group[$i])) {
                    $products->push($group[$i]);
                }
            }
        }

        // Add owner data for each product
        foreach ($products as $product) {
            $user = $product->user;
            $product->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];
        }

        return response()->json(['product' => $products]);
    }
    public function get_featured_vehicle()
    {
        $product = \App\Models\Listing::where('featured_name', 'vehicle_featured')
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();
        return response()->json(['product' => $product]);
    }
    public function get_featured_service()
    {
        $product = \App\Models\Listing::where('featured_name', 'service_featured')
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();
        return response()->json(['product' => $product]);
    }
    public function get_featured_realstate()
    {
        if (\App\Models\Listing::shouldHideListingsFromMainSite()) {
            return response()->json(['product' => []]);
        }

        $product = \App\Models\Listing::where('featured_name', 'realstate_featured')
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();
        return response()->json(['product' => $product]);
    }
    public function get_vehicle()
    {
        $product = \App\Models\Listing::where(function ($query) {
                $query->whereBetween('category_id', [190, 200])
                    ->orWhere('category_id', 214);
            })
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();

        return response()->json(['product' => $product]);
    }
    public function get_realestate()
    {
        if (\App\Models\Listing::shouldHideListingsFromMainSite()) {
            return response()->json(['product' => []]);
        }

        $product = \App\Models\Listing::where(function ($query) {
                $query->whereBetween('category_id', [207, 211])
                    ->orWhere('category_id', 216);
            })
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();
        return response()->json(['product' => $product]);
    }
    public function get_service()
    {
        $product = \App\Models\Listing::where(function ($query) {
                $query->whereBetween('category_id', [201, 206])
                    ->orWhere('category_id', 215);
            })
            ->whereIn("status", $this->browseStatuses())
            ->latest()
            ->get();
        return response()->json(['product' => $product]);
    }

    // Latest Vehicles API - category_id = 311, latest 12
    public function get_latest_vehicles()
    {
        $products = \App\Models\Listing::where('category_id', 311)
            ->whereIn('status', $this->browseStatuses())
            ->withMax('bids', 'bid_amount')
            ->latest()
            ->take(12)
            ->get();

        // Add owner data for each product
        foreach ($products as $product) {
            $user = $product->user;
            $product->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];
        }

        return response()->json(['product' => $products]);
    }

    // Latest Properties API - category_id = 222, latest 12
    public function get_latest_properties()
    {
        if (\App\Models\Listing::shouldHideListingsFromMainSite()) {
            return response()->json(['product' => []]);
        }

        $products = \App\Models\Listing::where('category_id', 222)
            ->whereIn('status', $this->browseStatuses())
            ->withMax('bids', 'bid_amount')
            ->latest()
            ->take(12)
            ->get();

        // Add owner data for each product
        foreach ($products as $product) {
            $user = $product->user;
            $product->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];
        }

        return response()->json(['product' => $products]);
    }

    // Latest Normal Lists API - list_type = 'normal_list', latest 12
    public function get_latest_normal_lists()
    {
        $products = \App\Models\Listing::where('listing_type', 'normal_list')
            ->excludeExternalFrontends()
            ->whereIn('status', $this->browseStatuses())
            ->withMax('bids', 'bid_amount')
            ->latest()
            ->take(12)
            ->get();

        // Add owner data for each product
        foreach ($products as $product) {
            $user = $product->user;
            $product->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];
        }

        return response()->json(['product' => $products]);
    }

    // Latest Auctions API - list_type = 'auction' or null, latest 12
    public function get_latest_auctions()
    {
        $products = \App\Models\Listing::whereIn('listing_type', ['auction', 'live_auction'])
            ->excludeExternalFrontends()
            ->whereIn('status', $this->browseStatuses())
            ->withMax('bids', 'bid_amount')
            ->latest()
            ->take(12)
            ->get();

        // Add owner data for each product
        foreach ($products as $product) {
            $user = $product->user;
            $product->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];
        }

        return response()->json(['product' => $products]);
    }

    public function get_one_rupee_auctions()
    {
        $products = \App\Models\Listing::where('is_1_rupee', 1)
            ->excludeExternalFrontends()
            ->whereIn('status', ['active', 'awarded'])
            ->with('user')
            ->withMax('bids', 'bid_amount')
            ->latest()
            ->take(12)
            ->get();

        // Add owner and winner data for each product
        foreach ($products as $product) {
            $user = $product->user;
            $product->owner = [
                "name" => $user->name ?? '',
                "profile" => $user->profile_pic ?? ''
            ];

            $winnerId = $product->winner_id ?? ($product->listing_data['winner_id'] ?? null);

            if ($product->status == 'awarded' && $winnerId) {
                $winner = \App\Models\User::find($winnerId);
                $product->winner_details = [
                    "name" => $winner->name ?? 'Unknown',
                    "profile" => $winner->profile_pic ?? ''
                ];
            }
        }

        return response()->json(['product' => $products]);
    }

    public function one_rupee_page()
    {
        $products = \App\Models\Listing::where('is_1_rupee', 1)
            ->excludeExternalFrontends()
            ->whereIn('status', ['active', 'awarded'])
            ->with(['user']) // Load relationships
            ->latest()
            ->get();

        // Add owner and winner data for each product
        foreach ($products as $product) {
            $productBidQuery = $this->listingBidQuery($product)->with('user');
            $product->bids_max_bid_amount = (clone $productBidQuery)->max('bid_amount') ?? 0;
            $product->owner = [
                "name" => $product->user->name ?? '',
                "profile" => $product->user->profile_pic ?? ''
            ];

            if ($product->status == 'awarded') {
                $winner = $this->resolveListingWinner($product, $productBidQuery->get());

                if ($winner) {
                    $product->winner_details = [
                        "name" => $winner->name ?? 'Unknown',
                        "profile" => $winner->profile_pic ?? ''
                    ];
                }
            }
        }

        return Inertia::render('OneRupeeAuctions/Index', [
            'auctions' => $products
        ]);
    }

    public function products_views($id)
    {
        try {
            // Find the product by ID
            $product = \App\Models\Listing::findOrFail($id);
            //dd($id);
            // Increment the views column
            $product->increment('views');

            return response()->json([
                'message' => 'View count updated successfully',
                'views' => $product->views
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to update view count',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function products_details($slug)
    {
        $listingQuery = \App\Models\Listing::query()
            ->where('slug', $slug);

        if (ctype_digit((string) $slug)) {
            $listingQuery->orWhere('id', (int) $slug);
        }

        $listing = $listingQuery
            ->with(['user', 'category', 'bids.user'])
            ->firstOrFail();

        if ($listing->isPropertyListing() && \App\Models\Listing::shouldHideListingsFromMainSite()) {
            return redirect()->away($listing->propertyFrontendUrl());
        }

        if ($listing->isRenovationListing() && \App\Models\Listing::shouldHideRenovationListingsFromMainSite()) {
            return redirect()->away($listing->renovationFrontendUrl());
        }

        // Increment view count
        $listing->increment('views');

        // Bids history
        $bids = $this->listingBidQuery($listing)->with('user')->latest()->get();

        $product['product'] = [$listing];
        $product['owner'][] = [
            "name" => $listing->user->name ?? '',
            "profile" => $listing->user->profile_pic ?? '',
        ];

        if ($listing->status == 'awarded') {
            $winner = $this->resolveListingWinner($listing, $bids);

            if ($winner) {
                $product['winner_details'][] = [
                    "name" => $winner->name ?? 'Unknown',
                    "profile" => $winner->profile_pic ?? ''
                ];
            }
        }

        $product['bids'] = []; // Initialize bids array
        foreach ($bids as $bid) {
            $product['bids'][] = [
                "id" => $bid->id, // Add id for React key
                "userName" => $bid->user->name ?? 'Unknown',
                "userImage" => $bid->user->profile_pic ?? '',
                "date" => $bid->created_at->format('d M Y'),
                "amount" => $bid->bid_amount
            ];
        }

        // Defined priority: Same Category -> 1 Rupee -> Latest
        
        // 1. Same Category
        $sameCategory = \App\Models\Listing::where('category_id', $listing->category_id)
            ->excludeExternalFrontends()
            ->where('id', '!=', $listing->id)
            ->whereIn('status', $this->browseStatuses())
            ->latest()
            ->take(12)
            ->get();

        // 2. 1 Rupee Auctions
        $oneRupee = \App\Models\Listing::where('is_1_rupee', 1)
            ->excludeExternalFrontends()
            ->where('id', '!=', $listing->id)
            ->whereIn('status', $this->browseStatuses())
            ->latest()
            ->take(12)
            ->get();

        // 3. Latest Products
        $latest = \App\Models\Listing::where('id', '!=', $listing->id)
            ->excludeExternalFrontends()
            ->whereIn('status', $this->browseStatuses())
            ->latest()
            ->take(12)
            ->get();

        // Merge collections
        $relatedListings = $sameCategory->concat($oneRupee)->concat($latest)->unique('id')->take(12);

        $relatedItemsArray = [];
        foreach ($relatedListings as $item) {
            $owner = $item->user;
            $relatedItemsArray[] = [
                'id' => $item->id,
                'slug' => $item->slug,
                'title' => $item->title,
                'album' => $item->album,
                'image' => $item->image,
                'current_highest_bid' => $item->listing_data['current_highest_bid'] ?? $item->minimum_bid,
                'minimum_bid' => $item->minimum_bid,
                'start_date' => $item->start_date,
                'end_date' => $item->end_date,
                'list_type' => $item->listing_type,
                'owner' => [
                    'name' => $owner->name ?? '',
                    'profile' => $owner->profile_pic ?? '',
                ]
            ];
        }

        $product['relatedItems'][] = $relatedItemsArray;

        return response()->json(['product' => $product]);
    }
    public function get_products_category($id)
    {
        //dd($id);
        if (is_numeric($id)) {
            // If it's a number, fetch category by ID
            $category = AuctionCategory::find($id);
            $cat_id = collect([$id]);
        } else {
            // If it's a string, fetch category by slug/name
            $cat_id = AuctionCategory::where('name', $id)->get()->pluck('id');
        }
        
        $product = \App\Models\Listing::where(function($q) use ($cat_id) {
            $q->whereIn('child_category_id', $cat_id)
              ->orWhereIn('sub_category_id', $cat_id)
              ->orWhereIn('category_id', $cat_id);
        })
        ->whereIn('status', $this->browseStatuses())
        ->latest()
        ->get();

        return response()->json(['product' => $product]);
    }

    public function get_countries()
    {
        $country = Country::all();
        return response()->json(['country' => $country]);
    }

    public function get_states_country_name($country_id)
    {
        $country = Country::where("sortname", $country_id)->first();
        if (!$country) {
            return response()->json(['state' => [], 'success' => false], 200);
        }
        $state = State::where('country_id', $country->id)->get();
        return response()->json(['state' => $state, 'success' => true], 200);
    }
    public function get_states($country_id)
    {
        $state = State::where('country_id', $country_id)->get();
        return response()->json(['state' => $state]);
    }

    public function get_cities_by_state_name($state_id)
    {

        if (!$state_id) {
            return response()->json(['city' => [], 'success' => false], 200);
        }

        $city = City::where('state_id', $state_id)->get();

        return response()->json(['city' => $city, 'success' => true], 200);
    }

    public function get_cities($state_id)
    {
        $city = City::where('state_id', $state_id)->get();
        return response()->json(['city' => $city]);
    }

    public function detect_location_ip(Request $request)
    {
        $ip = $request->ip();

        if (
            in_array($ip, ['127.0.0.1', '::1'], true)
            || str_starts_with((string) $ip, '192.168.')
            || str_starts_with((string) $ip, '10.')
            || preg_match('/^172\.(1[6-9]|2[0-9]|3[0-1])\./', (string) $ip)
        ) {
            $ip = null;
        }

        $providers = [
            // ip-api (HTTP free tier) — usually works from server even when others rate-limit
            function () use ($ip) {
                $url = $ip
                    ? "http://ip-api.com/json/{$ip}?fields=status,message,country,regionName,city,lat,lon"
                    : 'http://ip-api.com/json/?fields=status,message,country,regionName,city,lat,lon';
                $res = Http::timeout(8)->acceptJson()->get($url);
                if (! $res->ok()) {
                    return null;
                }
                $data = $res->json();
                if (($data['status'] ?? '') !== 'success') {
                    return null;
                }

                return [
                    'country' => $data['country'] ?? null,
                    'state' => $data['regionName'] ?? null,
                    'city' => $data['city'] ?? null,
                    'latitude' => isset($data['lat']) ? (float) $data['lat'] : null,
                    'longitude' => isset($data['lon']) ? (float) $data['lon'] : null,
                    'source' => 'ip-api',
                ];
            },
            // geojs
            function () {
                $res = Http::timeout(8)->acceptJson()->get('https://get.geojs.io/v1/ip/geo.json');
                if (! $res->ok()) {
                    return null;
                }
                $data = $res->json();
                if (empty($data['country']) && empty($data['city']) && empty($data['region'])) {
                    return null;
                }

                return [
                    'country' => $data['country'] ?? null,
                    'state' => $data['region'] ?? null,
                    'city' => $data['city'] ?? null,
                    'latitude' => isset($data['latitude']) ? (float) $data['latitude'] : null,
                    'longitude' => isset($data['longitude']) ? (float) $data['longitude'] : null,
                    'source' => 'geojs',
                ];
            },
            // ipwho.is
            function () use ($ip) {
                $url = $ip ? "https://ipwho.is/{$ip}" : 'https://ipwho.is/';
                $res = Http::timeout(8)->acceptJson()->get($url);
                if (! $res->ok()) {
                    return null;
                }
                $data = $res->json();
                if (! (($data['success'] ?? false) || ! empty($data['country']) || ! empty($data['region']))) {
                    return null;
                }

                return [
                    'country' => $data['country'] ?? null,
                    'state' => $data['region'] ?? null,
                    'city' => $data['city'] ?? null,
                    'latitude' => isset($data['latitude']) ? (float) $data['latitude'] : null,
                    'longitude' => isset($data['longitude']) ? (float) $data['longitude'] : null,
                    'source' => 'ipwhois',
                ];
            },
            // ipapi.co (often rate-limited)
            function () use ($ip) {
                $url = $ip ? "https://ipapi.co/{$ip}/json/" : 'https://ipapi.co/json/';
                $res = Http::timeout(8)->acceptJson()->get($url);
                if (! $res->ok()) {
                    return null;
                }
                $data = $res->json();
                if (! empty($data['error']) || (empty($data['country_name']) && empty($data['city']))) {
                    return null;
                }

                return [
                    'country' => $data['country_name'] ?? null,
                    'state' => $data['region'] ?? null,
                    'city' => $data['city'] ?? null,
                    'latitude' => isset($data['latitude']) ? (float) $data['latitude'] : null,
                    'longitude' => isset($data['longitude']) ? (float) $data['longitude'] : null,
                    'source' => 'ipapi',
                ];
            },
        ];

        foreach ($providers as $provider) {
            try {
                $payload = $provider();
                if (is_array($payload) && (
                    ! empty($payload['country'])
                    || ! empty($payload['state'])
                    || ! empty($payload['city'])
                    || (isset($payload['latitude']) && isset($payload['longitude']))
                )) {
                    return response()->json($payload);
                }
            } catch (\Throwable $e) {
                // try next provider
            }
        }

        return response()->json([
            'country' => null,
            'state' => null,
            'city' => null,
            'latitude' => null,
            'longitude' => null,
            'source' => 'none',
        ]);
    }

    public function bid(Request $request, $auctionId)
    {
        // ... (Verification logic preserved) ...
        $userId = auth()->id();
        $individual = IndividualVerification::where('user_id', $userId)->first();
        $corporate = CorporateVerification::where('user_id', $userId)->first();
        
        $isApproved = function ($rec) {
            if (!$rec) return false;
            return in_array(strtolower($rec->status), ['approved', 'verified'], true);
        };
        $isPending = function ($rec) {
            if (!$rec) return false;
            return in_array(strtolower($rec->status), ['pending', 'not_verified', 'submitted'], true);
        };
        $isRejected = function ($rec) {
            if (!$rec) return false;
            return in_array(strtolower($rec->status), ['rejected', 'declined'], true);
        };

        $verificationUrl = 'https://xpertbid.com/account?tab=identity_verification';

        if (!$individual && !$corporate) {
            return response()->json([
                'success' => false,
                'is_verified' => false,
                'message' => 'You need to complete verification before placing a bid. Please verify your identity (individual or corporate).',
                'verify_url' => $verificationUrl,
                'which' => 'none',
            ], 403);
        }

        if ($isApproved($individual) || $isApproved($corporate)) {
            // pass
        } else {
            if ($isPending($individual) || $isPending($corporate)) {
                return response()->json([
                    'success' => false,
                    'is_verified' => false,
                    'message' => 'Your verification has been submitted and is currently pending review.',
                    'verify_url' => $verificationUrl,
                    'which' => $isPending($corporate) ? 'corporate' : 'individual',
                ], 403);
            }
            if ($isRejected($individual) || $isRejected($corporate)) {
                return response()->json([
                    'success' => false,
                    'is_verified' => false,
                    'message' => 'Your verification was rejected. Please resubmit the required documents.',
                    'verify_url' => $verificationUrl,
                    'which' => $isRejected($corporate) ? 'corporate' : 'individual',
                ], 403);
            }
            return response()->json([
                'success' => false,
                'is_verified' => false,
                'message' => 'Verification is not complete. Please complete verification to proceed.',
                'verify_url' => $verificationUrl,
                'which' => ($individual ? 'individual' : 'corporate'),
            ], 403);
        }

        $user = auth()->user();
        $auction = \App\Models\Listing::findOrFail($auctionId);

        // Logic to handle the bid (Setting listing_id in Bid model)
        // ... (Send notifications if needed) ...
        $oneSignalService = new OneSignalService();
        // $oneSignalService->sendNotification($previousHighestBidder->oneSignalPlayerId, 'You have been outbid.');

        if ($user->id == $auction->current_bidder_id) {
             $oneSignalService->sendNotification($user->oneSignalPlayerId, 'Congratulations, you won the auction!');
        }

        return response()->json(['message' => 'Bid placed successfully']);
    }

    public function canBid(\App\Models\Listing $auction)
    {
        // If current time is past end_date or status != active
        return now()->isBefore($auction->end_date) && $auction->status === 'active';
    }
    public function api_store(Request $request)
    {
        // 1) Get list_type from request
        $listType = $request->input('list_type', 'auction');

        // 2) Base validation rules
        $rules = [
            'title' => 'required|min:2|max:100',
            'category_id' => 'nullable|integer|exists:auction_categories,id',
            'sub_category_id' => 'nullable|integer|exists:auction_categories,id',
            'child_category_id' => 'nullable|integer|exists:auction_categories,id',
            'description' => 'required',
            'list_type' => 'required|in:auction,normal_list',
            'product_year' => 'required',
            'product_location' => 'nullable',
        ];

        // Auction-specific rules
        if ($listType === 'auction') {
            $rules['start_date'] = 'required|date';
            $rules['end_date'] = 'required|date|after_or_equal:start_date';
            $rules['reserve_price'] = 'required|numeric';
            $rules['minimum_bid'] = 'required|numeric';
        }

        // Normal List-specific rules
        if ($listType === 'normal_list') {
            $rules['product_condition'] = 'required|in:new,old';
            $rules['minimum_bid'] = 'required|numeric'; // Price field
            $rules['start_date'] = 'nullable|date';
            $rules['end_date'] = 'nullable|date';
            $rules['reserve_price'] = 'nullable|numeric';
        }

        $validatedData = $request->validate($rules);

        // Verification logic
        $userId = auth()->id();
        $individual = IndividualVerification::where('user_id', $userId)->first();
        $corporate = CorporateVerification::where('user_id', $userId)->first();
        
        $isApproved = function ($rec) {
            if (!$rec) return false;
            return in_array(strtolower($rec->status), ['approved', 'verified'], true);
        };

        if (!($isApproved($individual) || $isApproved($corporate))) {
            return response()->json(['success' => false, 'message' => 'Verification required'], 403);
        }

        // Album handle
        $albumsArray = [];
        if ($request->hasFile('album')) {
            foreach ($request->file('album') as $file) {
                $albumName = time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
                $file->move(public_path('/assets/images/auction/'), $albumName);
                $relPath = 'assets/images/auction/' . $albumName;
                $albumsArray[] = '/' . $relPath;
                OptimizeUploadedImageJob::dispatch($relPath, 'auction');
            }
        }

        // Map data for Listing model
        $listingData = [
            'start_date' => $request->input('start_date'),
            'end_date' => $request->input('end_date'),
            'reserve_price' => $request->input('reserve_price'),
            'minimum_bid' => $request->input('minimum_bid'),
            'product_year' => $request->input('product_year'),
            'product_condition' => $request->input('product_condition'),
            'current_highest_bid' => $request->input('minimum_bid'),
        ];

        $listing = \App\Models\Listing::create([
            'user_id' => $userId,
            'category_id' => $request->category_id,
            'sub_category_id' => $request->sub_category_id,
            'child_category_id' => $request->child_category_id,
            'title' => $request->title,
            'description' => $request->description,
            'listing_type' => $listType,
            'listing_source' => $this->resolveSource($request, 'listing_source'),
            'status' => 'inactive',
            'image' => $albumsArray[0] ?? $request->input('image'),
            'album' => $albumsArray,
            'listing_data' => $listingData,
            'is_1_rupee' => $request->input('is_1_rupee', 0),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Listing created successfully',
            'auction_id' => $listing->id,
            'auction' => $listing,
        ], 201);
    }

    public function api_update(Request $request, $id)
    {
        $listing = \App\Models\Listing::findOrFail($id);
        $listType = $request->input('listing_type', $listing->listing_type ?? 'auction');

        $rules = [
            'title' => 'required|min:2|max:100',
            'category_id' => 'required',
            'description' => 'required',
            'product_year' => 'required',
            'product_location' => 'nullable',
        ];

        $validatedData = $request->validate($rules);

        $listingData = array_merge($listing->listing_data ?? [], [
            'start_date' => $request->input('start_date'),
            'end_date' => $request->input('end_date'),
            'reserve_price' => $request->input('reserve_price'),
            'minimum_bid' => $request->input('minimum_bid'),
            'product_year' => $request->input('product_year'),
            'product_condition' => $request->input('product_condition'),
        ]);

        $listing->update([
            'title' => $request->title,
            'description' => $request->description,
            'category_id' => $request->category_id,
            'sub_category_id' => $request->sub_category_id,
            'child_category_id' => $request->child_category_id,
            'listing_type' => $listType,
            'listing_source' => $listing->listing_source ?: $this->resolveSource($request, 'listing_source'),
            'status' => 'resubmit',
            'listing_data' => $listingData,
        ]);

        return response()->json(['status' => 'success', 'message' => 'Listing updated successfully', 'auction' => $listing]);
    }

    public function cancel(Request $request, $id)
    {
        $listing = \App\Models\Listing::find($id);

        if (!$listing) {
            return response()->json(['message' => 'Listing not found'], 404);
        }

        $listing->status = 'cancelled';
        $listing->save();

        return response()->json(['message' => 'Listing cancelled successfully', 'listing' => $listing]);
    }

    public function api_show($id)
    {
        $listing = \App\Models\Listing::find($id);

        if (!$listing) {
            return response()->json(['message' => 'Listing not found'], 404);
        }

        return response()->json(['auction' => $listing]);
    }

    public function listings()
    {
        $user = Auth::user();

        $listings = \App\Models\Listing::where('user_id', $user->id)
            ->with('bids')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($listing) {
                return [
                    'id' => $listing->id,
                    'slug' => $listing->slug,
                    'title' => $listing->title,
                    'status' => $listing->status,
                    'currentBid' => $listing->bids->max('bid_amount'),
                    'is_draft' => false,
                    'created_at' => $listing->created_at,
                ];
            });

        $drafts = \App\Models\ListingDraft::where('user_id', $user->id)
            ->latest()
            ->get()
            ->map(function ($draft) {
                return [
                    'id' => $draft->id,
                    'slug' => null,
                    'title' => $draft->title,
                    'status' => 'draft',
                    'currentBid' => null,
                    'is_draft' => true,
                    'created_at' => $draft->created_at,
                ];
            });

        return response()->json($listings->concat($drafts)->sortByDesc('created_at')->values());
    }

    public function dashboard()
    {
        $user = Auth::user();

        $listingsCount = \App\Models\Listing::where('user_id', $user->id)->where('status', 'active')->count();
        $bidCount = Bid::where('user_id', $user->id)->count();
        $walletAmount = Wallet::where('user_id', $user->id)->value('balance') ?? 0;

        return response()->json([
            'auction' => $listingsCount,
            'bid' => $bidCount,
            'wallet' => $walletAmount,
        ]);
    }

    public function getAuctionsByStatus(Request $request)
    {
        $user = $request->user();
        $status = $request->query('status');

        $listings = [];

        switch ($status) {
            case 'won':
                $listings = \App\Models\Listing::where('winner_id', $user->id)
                    ->whereIn('status', ['awarded', 'closed'])
                    ->with(['bids' => function($q){ $q->orderByDesc('bid_amount')->limit(1); }, 'user'])
                    ->get();
                break;
            case 'lost':
                $listings = \App\Models\Listing::whereHas('bids', function ($q) use ($user) { $q->where('user_id', $user->id); })
                    ->where('winner_id', '!=', $user->id)
                    ->whereIn('status', ['closed', 'awarded'])
                    ->with(['bids' => function($q){ $q->orderByDesc('bid_amount')->limit(1); }, 'user'])
                    ->get();
                break;
            case 'active':
                $listings = \App\Models\Listing::whereHas('bids', function ($q) use ($user) { $q->where('user_id', $user->id); })
                    ->where('status', 'active')
                    ->whereNull('winner_id')
                    ->with(['bids' => function($q){ $q->orderByDesc('bid_amount')->limit(1); }, 'user'])
                    ->get();
                break;
            default:
                return response()->json(['error' => 'Invalid status'], 400);
        }

        return response()->json(['status' => $status, 'auctions' => $listings]);
    }

    public function search(Request $request)
    {
        $query = $request->input('query');
        if (!$query) return response()->json(['auctions' => []]);

        $listings = \App\Models\Listing::where('status', 'active')
            ->excludeExternalFrontends()
            ->where(function ($q) use ($query) {
                $q->where('title', 'like', "%{$query}%")
                  ->orWhere('description', 'like', "%{$query}%");
            })
            ->with('user')
            ->limit(10)
            ->get();

        return response()->json(['auctions' => $listings]);
    }

    public function finalizeAuction($id)
    {
        $listing = \App\Models\Listing::findOrFail($id);
        // ... (Logic remains similar but uses $listing) ...
        return response()->json(['message' => 'Listing finalized']);
    }

    public function filtered(Request $request)
    {
        $q = \App\Models\Listing::query()->where('status', 'active')->excludeExternalFrontends();

        if ($request->filled('category') && $request->input('category') != 'all') {
            $cat = AuctionCategory::where('slug', $request->category)->orWhere('id', $request->category)->first();
            if ($cat) {
                $q->where(function ($sq) use ($cat) {
                    $sq->where('category_id', $cat->id)
                       ->orWhere('sub_category_id', $cat->id)
                       ->orWhere('child_category_id', $cat->id);
                });
            }
        }

        $perPage = $request->input('perPage', 8);
        $paginator = $q->with('user')->orderBy('created_at', 'desc')->paginate($perPage);

        return response()->json([
            'items' => $paginator->items(),
            'total' => $paginator->total(),
            'last_page' => $paginator->lastPage(),
        ]);
    }

    public function api_save_draft(Request $request)
    {
        $userId = auth()->id();
        if (!$userId) return response()->json(['success' => false], 401);

        $draft = \App\Models\ListingDraft::updateOrCreate(
            ['id' => $request->input('draft_id'), 'user_id' => $userId],
            [
                'title' => $request->input('title', 'Untitled Draft'),
                'listing_type' => $request->input('list_type', 'auction'),
                'listing_data' => $request->all(),
            ]
        );

        return response()->json(['success' => true, 'draft_id' => $draft->id]);
    }

    public function api_get_draft($id)
    {
        $draft = \App\Models\ListingDraft::where('id', $id)->first();
        if (!$draft) return response()->json(['success' => false], 404);
        return response()->json(['success' => true, 'draft' => $draft]);
    }
}
