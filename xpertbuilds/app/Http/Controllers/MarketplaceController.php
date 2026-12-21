<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\DynamicField;
use App\Models\Listing;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MarketplaceController extends Controller
{
    protected function listingTypeFromSlug(?string $typeSlug): ?string
    {
        return match ($typeSlug) {
            'auctions' => 'auction',
            'normal-products' => 'normal',
            default => null,
        };
    }

    protected function listingTypeSlug(string $type): string
    {
        return $type === 'normal' ? 'normal-products' : 'auctions';
    }

    protected function canonicalMarketplaceUrl(?string $slug, string $type, Request $request): string
    {
        $query = collect($request->query())
            ->except(['type', 'category', 'page'])
            ->filter(fn ($value) => $value !== null && $value !== '')
            ->all();

        if ($slug && $slug !== 'all') {
            $url = route('marketplace.type', [
                'slug' => $slug,
                'typeSlug' => $this->listingTypeSlug($type),
            ]);
        } else {
            $url = route('marketplace.index');
            $query['type'] = $type === 'normal' ? 'normal' : 'auction';
        }

        return empty($query) ? $url : $url . '?' . http_build_query($query);
    }

    public function index(Request $request, ?string $slug = null, ?string $typeSlug = null)
    {
        $typeFromPath = $this->listingTypeFromSlug($typeSlug);
        $requestedType = $typeFromPath ?: $request->input('type', 'auction');
        $type = $requestedType === 'normal' ? 'normal' : 'auction';

        $activeListingCounts = Listing::query()
            ->where('status', 'active')
            ->get(['category_id', 'sub_category_id', 'child_category_id']);

        $activeCategoryIdSet = [];
        foreach ($activeListingCounts as $row) {
            if ($row->category_id) {
                $activeCategoryIdSet[(int) $row->category_id] = true;
            }
            if ($row->sub_category_id) {
                $activeCategoryIdSet[(int) $row->sub_category_id] = true;
            }
            if ($row->child_category_id) {
                $activeCategoryIdSet[(int) $row->child_category_id] = true;
            }
        }

        $categoryHasListings = static fn ($id): bool => isset($activeCategoryIdSet[(int) $id]);

        $categories = Category::with([
            'subCategories' => function ($q) {
                $q->orderBy('name')->with([
                    'childCategories' => fn ($cq) => $cq->orderBy('name'),
                ]);
            },
        ])
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get()
            ->map(function ($root) use ($categoryHasListings) {
                $filteredSubs = $root->subCategories
                    ->map(function ($sub) use ($categoryHasListings) {
                        $filteredChildren = $sub->childCategories
                            ->filter(fn ($child) => $categoryHasListings($child->id))
                            ->values();
                        $sub->setRelation('childCategories', $filteredChildren);
                        return $sub;
                    })
                    ->filter(fn ($sub) => $categoryHasListings($sub->id) || $sub->childCategories->isNotEmpty())
                    ->values();

                $root->setRelation('subCategories', $filteredSubs);
                return $root;
            })
            ->filter(fn ($root) => $categoryHasListings($root->id) || $root->subCategories->isNotEmpty())
            ->values();

        $activeSlug = $slug ?? $request->input('category');

        $query = Listing::query()
            ->where('status', 'active')
            ->with([
                'user:id,name,profile_pic',
                'category:id,name,slug',
            ])
            ->withCount('bids')
            ->withMax('bids', 'bid_amount');

        $categoryScopeIds = null;
        $currentCategory = null;
        $currentTopCategory = null;
        $subcategoryTabs = collect();
        $currentSubcategory = null;
        $childCategoryTabs = collect();

        if ($activeSlug && $activeSlug !== 'all') {
            $currentCategory = $categories->firstWhere('slug', $activeSlug)
                ?: Category::where('slug', $activeSlug)
                    ->orderByRaw('CASE WHEN parent_id IS NULL AND sub_category_id IS NULL THEN 0 ELSE 1 END')
                    ->orderBy('id')
                    ->first();

            if ($currentCategory) {
                $categoryIds = collect([$currentCategory->id]);
                $subCategoryIds = collect([$currentCategory->id]);
                $childCategoryIds = collect([$currentCategory->id]);

                if (is_null($currentCategory->parent_id) && is_null($currentCategory->sub_category_id)) {
                    $subIds = Category::where('parent_id', $currentCategory->id)
                        ->whereNull('sub_category_id')
                        ->pluck('id');
                    $childIds = Category::where('parent_id', $currentCategory->id)
                        ->whereNotNull('sub_category_id')
                        ->pluck('id');

                    $subCategoryIds = $subCategoryIds->merge($subIds);
                    $childCategoryIds = $childCategoryIds->merge($childIds);
                } elseif (!is_null($currentCategory->parent_id) && is_null($currentCategory->sub_category_id)) {
                    $childIds = Category::where('sub_category_id', $currentCategory->id)->pluck('id');
                    $childCategoryIds = $childCategoryIds->merge($childIds);
                }

                $categoryIds = $categoryIds->unique()->values();
                $subCategoryIds = $subCategoryIds->unique()->values();
                $childCategoryIds = $childCategoryIds->unique()->values();

                $categoryScopeIds = [
                    'category' => $categoryIds,
                    'subcategory' => $subCategoryIds,
                    'child' => $childCategoryIds,
                ];

                $query->where(function ($q) use ($categoryIds, $subCategoryIds, $childCategoryIds) {
                    $q->whereIn('category_id', $categoryIds)
                        ->orWhereIn('sub_category_id', $subCategoryIds)
                        ->orWhereIn('child_category_id', $childCategoryIds);
                });

                if (is_null($currentCategory->parent_id) && is_null($currentCategory->sub_category_id)) {
                    $currentTopCategory = $categories->firstWhere('id', $currentCategory->id) ?: $currentCategory;
                } elseif (!is_null($currentCategory->parent_id) && is_null($currentCategory->sub_category_id)) {
                    $currentTopCategory = $categories->firstWhere('id', $currentCategory->parent_id)
                        ?: Category::find($currentCategory->parent_id);
                    $currentSubcategory = $currentCategory;
                } elseif (!is_null($currentCategory->sub_category_id)) {
                    $currentSubcategory = Category::find($currentCategory->sub_category_id);
                    $topId = $currentCategory->parent_id ?: $currentSubcategory?->parent_id;
                    $currentTopCategory = $topId
                        ? ($categories->firstWhere('id', $topId) ?: Category::find($topId))
                        : null;
                }

                if ($currentTopCategory) {
                    $subcategoryTabs = Category::with('childCategories')
                        ->where('parent_id', $currentTopCategory->id)
                        ->whereNull('sub_category_id')
                        ->orderBy('name')
                        ->get()
                        ->filter(function ($category) use ($categoryHasListings) {
                            if ($categoryHasListings($category->id)) {
                                return true;
                            }
                            return $category->childCategories->contains(fn ($child) => $categoryHasListings($child->id));
                        })
                        ->values();

                    if ($currentSubcategory) {
                        $childCategoryTabs = Category::where('parent_id', $currentTopCategory->id)
                            ->where('sub_category_id', $currentSubcategory->id)
                            ->orderBy('name')
                            ->get()
                            ->filter(fn ($category) => $categoryHasListings($category->id))
                            ->values();
                    }
                }
            }
        }

        // Check availability across Auction vs Normal in current category scope
        $availabilityQuery = Listing::query()->where('status', 'active');
        if ($categoryScopeIds) {
            $availabilityQuery->where(function ($q) use ($categoryScopeIds) {
                $q->whereIn('category_id', $categoryScopeIds['category'])
                    ->orWhereIn('sub_category_id', $categoryScopeIds['subcategory'])
                    ->orWhereIn('child_category_id', $categoryScopeIds['child']);
            });
        }

        $availableTypeCounts = [
            'auction' => (clone $availabilityQuery)->where('list_type', 'auction')->count(),
            'normal' => (clone $availabilityQuery)->where('list_type', 'normal')->count(),
        ];

        if (($availableTypeCounts[$type] ?? 0) === 0) {
            $fallbackType = $type === 'auction' && ($availableTypeCounts['normal'] ?? 0) > 0
                ? 'normal'
                : ($type === 'normal' && ($availableTypeCounts['auction'] ?? 0) > 0 ? 'auction' : null);

            if ($fallbackType && $fallbackType !== $type) {
                return redirect()->to($this->canonicalMarketplaceUrl($currentCategory?->slug ?? $slug, $fallbackType, $request));
            }
        }

        // Price range filter
        $minPriceInput = $request->input('priceMin');
        $maxPriceInput = $request->input('priceMax');
        $hasMinPrice = is_numeric($minPriceInput);
        $hasMaxPrice = is_numeric($maxPriceInput);

        if ($hasMinPrice || $hasMaxPrice) {
            $minPrice = $hasMinPrice ? (float) $minPriceInput : 0;
            $maxPrice = $hasMaxPrice ? (float) $maxPriceInput : 999999999999;

            if ($maxPrice < $minPrice) {
                [$minPrice, $maxPrice] = [$maxPrice, $minPrice];
            }

            $query->whereRaw(
                "CASE WHEN list_type = 'auction' THEN COALESCE(minimum_bid, price, 0) ELSE COALESCE(price, 0) END BETWEEN ? AND ?",
                [$minPrice, $maxPrice]
            );
        }

        // Search filter
        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('title', 'LIKE', "%{$search}%")
                    ->orWhere('description', 'LIKE', "%{$search}%");
            });
        }

        // Location filters (country / state / city stored on listings)
        if ($request->filled('country')) {
            $query->where('country', $request->input('country'));
        }
        if ($request->filled('state')) {
            $query->where('state', $request->input('state'));
        }
        if ($request->filled('city')) {
            $query->where('city', $request->input('city'));
        }

        // Dynamic field filtering (df_<id>=value)
        $dynamicFilterInputs = collect($request->query())
            ->filter(fn ($value, $key) => str_starts_with((string) $key, 'df_') && $value !== null && $value !== '');

        if ($dynamicFilterInputs->isNotEmpty()) {
            $fieldIds = $dynamicFilterInputs
                ->keys()
                ->map(fn ($key) => (int) str_replace('df_', '', (string) $key))
                ->filter()
                ->values();

            $dynamicFieldMap = DynamicField::whereIn('id', $fieldIds)->get()->keyBy('id');

            $dynamicFilterInputs->each(function ($value, $key) use ($query, $dynamicFieldMap) {
                $fieldId = (int) str_replace('df_', '', (string) $key);
                if (!$fieldId) {
                    return;
                }

                $field = $dynamicFieldMap->get($fieldId);
                $fieldName = $field?->field_name ? trim((string) $field->field_name) : '';
                $fieldIdKey = "field_{$fieldId}";

                $values = collect(explode(',', (string) $value))
                    ->map(fn ($item) => trim((string) $item))
                    ->filter(fn ($item) => $item !== '')
                    ->values();

                if ($values->isEmpty()) {
                    return;
                }

                $query->where(function ($fieldQuery) use ($values, $fieldIdKey, $fieldName) {
                    foreach ($values as $singleValue) {
                        $fieldQuery->orWhere("category_features->{$fieldIdKey}", $singleValue);
                        if ($fieldName !== '') {
                            $fieldQuery->orWhere("category_features->{$fieldName}", $singleValue);
                        }
                    }
                });
            });
        }

        // Listing type filter
        $query->where('list_type', $type);

        // Auction-specific filters
        if ($type === 'auction') {
            $endingWithin = $request->input('ending_within');
            if (in_array($endingWithin, ['24h', '3d', '7d'], true)) {
                $cutoff = match ($endingWithin) {
                    '24h' => now()->addHours(24),
                    '3d' => now()->addDays(3),
                    '7d' => now()->addDays(7),
                };
                $query->whereNotNull('end_at')
                    ->where('end_at', '>', now())
                    ->where('end_at', '<=', $cutoff);
            }

            $bidStatus = $request->input('bid_status');
            if ($bidStatus === 'has_bids') {
                $query->whereHas('bids');
            } elseif ($bidStatus === 'no_bids') {
                $query->whereDoesntHave('bids');
            }
        }

        // Dynamic fields for sidebar
        $dynamicFields = collect();
        if ($currentCategory) {
            $dynamicCategoryIds = collect([$currentCategory->id]);
            if (!is_null($currentCategory->parent_id)) {
                $dynamicCategoryIds->push($currentCategory->parent_id);
            }
            if (!is_null($currentCategory->sub_category_id)) {
                $dynamicCategoryIds->push($currentCategory->sub_category_id);
            }

            $dynamicFields = DynamicField::query()
                ->where(function ($q) use ($dynamicCategoryIds) {
                    $q->whereIn('category_id', $dynamicCategoryIds->unique()->values())
                        ->orWhereNull('category_id');
                })
                ->where(function ($q) use ($type) {
                    $q->where('listing_type', $type)
                        ->orWhere('listing_type', 'all')
                        ->orWhereNull('listing_type');
                })
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(['id', 'field_name', 'label', 'input_type', 'options']);
        }

        // Distinct location options from active listings
        $countries = Listing::query()
            ->where('status', 'active')
            ->whereNotNull('country')
            ->where('country', '!=', '')
            ->distinct()
            ->orderBy('country')
            ->pluck('country')
            ->values();

        $states = collect();
        if ($request->filled('country')) {
            $states = Listing::query()
                ->where('status', 'active')
                ->where('country', $request->input('country'))
                ->whereNotNull('state')
                ->where('state', '!=', '')
                ->distinct()
                ->orderBy('state')
                ->pluck('state')
                ->values();
        }

        $cities = collect();
        if ($request->filled('state')) {
            $citiesQuery = Listing::query()
                ->where('status', 'active')
                ->where('state', $request->input('state'))
                ->whereNotNull('city')
                ->where('city', '!=', '');
            if ($request->filled('country')) {
                $citiesQuery->where('country', $request->input('country'));
            }
            $cities = $citiesQuery->distinct()->orderBy('city')->pluck('city')->values();
        }

        $sort = $request->input('sort', 'featured');
        $effectivePriceSql = "CASE WHEN list_type = 'auction' THEN COALESCE((SELECT MAX(bid_amount) FROM bids WHERE bids.listing_id = listings.id AND bids.deleted_at IS NULL), minimum_bid, price, 0) ELSE COALESCE(price, 0) END";

        if ($sort === 'price_low') {
            $query->orderByRaw("{$effectivePriceSql} ASC")->latest('id');
        } elseif ($sort === 'price_high') {
            $query->orderByRaw("{$effectivePriceSql} DESC")->latest('id');
        } elseif ($sort === 'most_viewed') {
            $query->orderByDesc('views')->latest('id');
        } elseif ($sort === 'ending_soon' && $type === 'auction') {
            $query->orderByRaw('CASE WHEN end_at IS NULL THEN 1 ELSE 0 END ASC, end_at ASC');
        } else {
            $query->orderByDesc('is_featured')->latest('id');
        }

        $products = $query
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Marketplace/Index', [
            'products' => $products,
            'categories' => $categories,
            'currentCategory' => $currentCategory,
            'currentTopCategory' => $currentTopCategory,
            'subcategoryTabs' => $subcategoryTabs,
            'currentSubcategory' => $currentSubcategory,
            'childCategoryTabs' => $childCategoryTabs,
            'countries' => $countries,
            'states' => $states,
            'cities' => $cities,
            'dynamicFields' => $dynamicFields,
            'filters' => $request->all(),
            'currentType' => $type,
            'availableTypeCounts' => $availableTypeCounts,
        ]);
    }

    public function locationOptions(Request $request)
    {
        $country = $request->input('country');
        $state = $request->input('state');

        $states = [];
        if ($country) {
            $states = Listing::query()
                ->where('status', 'active')
                ->where('country', $country)
                ->whereNotNull('state')
                ->where('state', '!=', '')
                ->distinct()
                ->orderBy('state')
                ->pluck('state')
                ->values();
        }

        $cities = [];
        if ($state) {
            $citiesQuery = Listing::query()
                ->where('status', 'active')
                ->where('state', $state)
                ->whereNotNull('city')
                ->where('city', '!=', '');
            if ($country) {
                $citiesQuery->where('country', $country);
            }
            $cities = $citiesQuery->distinct()->orderBy('city')->pluck('city')->values();
        }

        return response()->json([
            'states' => $states,
            'cities' => $cities,
        ]);
    }
}
