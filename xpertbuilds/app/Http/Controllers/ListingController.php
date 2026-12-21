<?php

namespace App\Http\Controllers;

use App\Mail\ListingSubmittedAdminMail;
use App\Mail\ListingSubmittedSellerMail;
use App\Models\Category;
use App\Models\DynamicField;
use App\Models\Listing;
use App\Models\ListingDraft;
use App\Services\CurrencyConverterService;
use App\Services\MediaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ListingController extends Controller
{
    public function __construct(
        protected CurrencyConverterService $converter,
        protected MediaService $mediaService
    ) {}

    public function index(): Response
    {
        $userId = Auth::id();

        $listings = Listing::query()
            ->with(['category:id,name', 'subCategory:id,name', 'childCategory:id,name'])
            ->where('user_id', $userId)
            ->latest()
            ->get();

        $drafts = ListingDraft::query()
            ->with(['category:id,name', 'subCategory:id,name'])
            ->where('user_id', $userId)
            ->latest()
            ->get();

        return Inertia::render('Listings/MyListings', [
            'listings' => $listings,
            'drafts' => $drafts,
        ]);
    }

    public function create(): Response
    {
        $user = Auth::user();
        $defaultLocation = $user && $user->address ? [
            'address' => $user->address,
            'country' => $user->country,
            'state' => $user->state,
            'city' => $user->city,
            'area' => $user->area,
            'latitude' => $user->latitude,
            'longitude' => $user->longitude,
            'map_url' => $user->map_url,
        ] : null;

        return Inertia::render('Listings/Create', [
            'categories' => $this->rootCategories(),
            'listing' => null,
            'isDraft' => false,
            'defaultLocation' => $defaultLocation,
        ]);
    }

    public function edit(Listing $listing): Response
    {
        abort_unless((int) $listing->user_id === (int) Auth::id(), 403);

        $hasPendingChanges = $listing->status === 'active' && ! empty($listing->pending_changes);
        $listingData = $listing->toArray();
        if ($hasPendingChanges && is_array($listing->pending_changes)) {
            $listingData = array_merge($listingData, $listing->pending_changes, [
                'id' => $listing->id,
                'slug' => $listing->slug,
                'status' => $listing->status,
                'user_id' => $listing->user_id,
                'is_featured' => $listing->is_featured,
            ]);
        }

        return Inertia::render('Listings/Create', [
            'categories' => $this->rootCategories(),
            'listing' => $listingData,
            'isDraft' => false,
            'hasPendingChanges' => $hasPendingChanges,
        ]);
    }

    public function editDraft(ListingDraft $draft): Response
    {
        abort_unless((int) $draft->user_id === (int) Auth::id(), 403);

        return Inertia::render('Listings/Create', [
            'categories' => $this->rootCategories(),
            'listing' => $draft,
            'isDraft' => true,
        ]);
    }

    public function getDynamicFields(int $categoryId, string $listingType): JsonResponse
    {
        $type = in_array($listingType, ['normal', 'auction'], true) ? $listingType : 'normal';
        $category = Category::find($categoryId);
        $ids = [];

        if ($category) {
            $ids[] = $category->id;
            if ($category->sub_category_id) {
                $ids[] = $category->sub_category_id;
            }
            if ($category->parent_id) {
                $ids[] = $category->parent_id;
            }
        }

        $fields = DynamicField::query()
            ->where(function ($q) use ($ids) {
                $q->whereNull('category_id');
                if (! empty($ids)) {
                    $q->orWhereIn('category_id', array_unique($ids));
                }
            })
            ->whereIn('listing_type', [$type, 'all'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json(['fields' => $fields]);
    }

    public function store(Request $request): RedirectResponse
    {
        if ($request->input('status') === 'draft') {
            $payload = $this->extractListingPayload($request, null, null);
            ListingDraft::create([
                ...$payload,
                'user_id' => Auth::id(),
            ]);

            return redirect()->route('my-listings')->with('success', 'Draft saved successfully.');
        }

        $validated = $this->validatePublish($request);
        $payload = $this->extractListingPayload($request, $validated, null);
        $this->ensureHasMedia($payload);
        $this->saveUserDefaultLocation($payload);

        $firstImage = $payload['images'][0] ?? null;

        $listing = Listing::create([
            ...$payload,
            'user_id' => Auth::id(),
            'status' => 'inactive',
            'meta_title' => $payload['title'],
            'meta_description' => Str::limit(strip_tags((string) ($payload['description'] ?? '')), 155),
            'og_image' => $firstImage,
            'robots' => 'index,follow',
        ]);

        $this->sendSubmissionEmails($listing, false);

        return redirect()->route('my-listings')->with('success', 'Listing submitted for admin approval!');
    }

    public function update(Request $request, Listing $listing): RedirectResponse
    {
        abort_unless((int) $listing->user_id === (int) Auth::id(), 403);

        $validated = $this->validatePublish($request, $listing);
        $payload = $this->extractListingPayload($request, $validated, $listing);
        $this->ensureHasMedia($payload);
        $this->saveUserDefaultLocation($payload);

        if ($listing->status === 'active') {
            $listing->update([
                'pending_changes' => $payload,
                'pending_changes_at' => now(),
            ]);

            $this->sendSubmissionEmails($listing, true);

            return redirect()
                ->route('my-listings')
                ->with('success', 'Your changes have been submitted for admin approval. Your listing remains live.');
        }

        $listing->update([
            ...$payload,
            'status' => $listing->status === 'rejected' ? 'inactive' : $listing->status,
            'og_image' => $payload['images'][0] ?? $listing->og_image,
        ]);

        $this->sendSubmissionEmails($listing, true);

        return redirect()->route('my-listings')->with('success', 'Listing updated successfully.');
    }

    protected function sendSubmissionEmails(Listing $listing, bool $isUpdate): void
    {
        $listing->loadMissing('user:id,name,email');

        if ($listing->user?->email) {
            try {
                Mail::to($listing->user->email)->send(new ListingSubmittedSellerMail($listing, $isUpdate));
            } catch (\Throwable $e) {
                Log::warning('ListingSubmittedSellerMail failed', ['listing_id' => $listing->id, 'error' => $e->getMessage()]);
            }
        }

        $adminEmail = env('ADMIN_EMAIL') ?: config('mail.from.address');
        if ($adminEmail) {
            try {
                Mail::to($adminEmail)->send(new ListingSubmittedAdminMail($listing, $isUpdate));
            } catch (\Throwable $e) {
                Log::warning('ListingSubmittedAdminMail failed', ['listing_id' => $listing->id, 'error' => $e->getMessage()]);
            }
        }
    }

    public function updateDraft(Request $request, ListingDraft $draft): RedirectResponse
    {
        abort_unless((int) $draft->user_id === (int) Auth::id(), 403);

        if ($request->input('status') === 'draft') {
            $payload = $this->extractListingPayload($request, null, $draft);
            $draft->update($payload);

            return redirect()->route('my-listings')->with('success', 'Draft updated successfully.');
        }

        $validated = $this->validatePublish($request, $draft);
        $payload = $this->extractListingPayload($request, $validated, $draft);
        $this->ensureHasMedia($payload);
        $this->saveUserDefaultLocation($payload);

        Listing::create([
            ...$payload,
            'user_id' => Auth::id(),
            'status' => 'inactive',
            'meta_title' => $payload['title'],
            'meta_description' => Str::limit(strip_tags((string) ($payload['description'] ?? '')), 155),
            'og_image' => $payload['images'][0] ?? null,
            'robots' => 'index,follow',
        ]);

        $draft->delete();

        return redirect()->route('my-listings')->with('success', 'Listing published for admin approval!');
    }

    public function cancel(Listing $listing): RedirectResponse
    {
        abort_unless((int) $listing->user_id === (int) Auth::id(), 403);
        $listing->update(['status' => 'cancelled']);
        $listing->delete();

        return back()->with('success', 'Listing cancelled.');
    }

    public function cancelDraft(ListingDraft $draft): RedirectResponse
    {
        abort_unless((int) $draft->user_id === (int) Auth::id(), 403);
        $draft->delete();

        return back()->with('success', 'Draft deleted.');
    }

    /**
     * Save the user's submitted address to their profile for pre-filling future listings.
     *
     * @param array<string, mixed> $payload
     */
    protected function saveUserDefaultLocation(array $payload): void
    {
        $user = Auth::user();
        if (! $user || empty($payload['address'])) {
            return;
        }

        $user->update([
            'address' => $payload['address'],
            'country' => $payload['country'] ?? null,
            'state' => $payload['state'] ?? null,
            'city' => $payload['city'] ?? null,
            'area' => $payload['area'] ?? null,
            'latitude' => $payload['latitude'] ?? null,
            'longitude' => $payload['longitude'] ?? null,
            'map_url' => $payload['map_url'] ?? null,
        ]);
    }

    /**
     * Ensure at least one image or video is present when publishing/updating a listing.
     *
     * @param array<string, mixed> $payload
     */
    protected function ensureHasMedia(array $payload): void
    {
        if (empty($payload['images']) && empty($payload['videos'])) {
            throw ValidationException::withMessages([
                'media' => 'Please upload at least 1 image or 1 video.',
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    protected function validatePublish(Request $request, Listing|ListingDraft|null $existing = null): array
    {
        return $request->validate([
            'list_type' => ['required', 'in:normal,auction'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'sub_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'child_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'selected_currency' => ['nullable', 'string', 'max:10'],

            // Location (extracted from GoogleLocationPicker)
            'address' => ['required', 'string', 'max:500'],
            'country' => ['nullable', 'string', 'max:120'],
            'state' => ['nullable', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:120'],
            'area' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric'],
            'longitude' => ['nullable', 'numeric'],
            'map_url' => ['nullable', 'string', 'max:1000'],

            // Normal fields
            'price' => ['nullable', 'numeric', 'min:0'],
            'discount_type' => ['nullable', 'in:percent,flat'],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'purchase_mode' => ['required_if:list_type,normal', 'nullable', 'in:whatsapp,checkout'],

            // Auction fields
            'minimum_bid' => ['required_if:list_type,auction', 'nullable', 'numeric', 'min:1'],
            'market_price' => ['nullable', 'numeric', 'min:0'],
            'start_at' => [
                'required_if:list_type,auction',
                'nullable',
                'date',
                Rule::when(
                    !$existing || ($existing->start_at?->format('Y-m-d\TH:i') !== $request->input('start_at')),
                    ['after_or_equal:today']
                ),
            ],
            'end_at' => [
                'required_if:list_type,auction',
                'nullable',
                'date',
                'after:start_at',
                Rule::when(
                    !$existing || ($existing->end_at?->format('Y-m-d\TH:i') !== $request->input('end_at')),
                    ['after_or_equal:tomorrow']
                ),
            ],

            // Media
            'new_images' => ['nullable', 'array', 'max:'.MediaService::MAX_IMAGES_COUNT],
            'new_images.*' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:'.MediaService::MAX_IMAGE_KB],
            'new_videos' => ['nullable', 'array', 'max:'.MediaService::MAX_VIDEOS_COUNT],
            'new_videos.*' => ['nullable', 'file', 'mimes:mp4,webm,mov', 'max:'.MediaService::MAX_VIDEO_KB],
        ]);
    }

    /**
     * @param array<string, mixed>|null $validated
     * @param Listing|ListingDraft|null $existing
     * @return array<string, mixed>
     */
    protected function extractListingPayload(Request $request, ?array $validated, $existing): array
    {
        $listType = $request->input('list_type', 'normal') === 'auction' ? 'auction' : 'normal';
        $currency = strtoupper((string) $request->input('selected_currency', 'PKR'));

        $variations = $this->decodeJsonArray($request->input('variations'));
        $categoryFeatures = $this->decodeJsonArray($request->input('category_features'));

        $price = $request->filled('price') ? $this->converter->toPkr((float) $request->input('price'), $currency) : null;
        $discountType = $request->filled('discount_type') ? (string) $request->input('discount_type') : null;
        $discountValue = $request->filled('discount_value') ? (float) $request->input('discount_value') : null;
        if ($discountValue !== null && $discountType === 'flat') {
            $discountValue = $this->converter->toPkr($discountValue, $currency);
        }

        // Convert variation prices to PKR
        if ($listType === 'normal' && ! empty($variations)) {
            $variations = array_values(array_map(function ($v) use ($currency) {
                $vPrice = isset($v['price']) && $v['price'] !== '' ? $this->converter->toPkr((float) $v['price'], $currency) : null;
                $vDiscType = $v['discount_type'] ?? null;
                $vDiscVal = isset($v['discount_value']) && $v['discount_value'] !== '' ? (float) $v['discount_value'] : null;
                if ($vDiscVal !== null && $vDiscType === 'flat') {
                    $vDiscVal = $this->converter->toPkr($vDiscVal, $currency);
                }

                return [
                    'name' => (string) ($v['name'] ?? ''),
                    'price' => $vPrice,
                    'discount_type' => $vDiscType,
                    'discount_value' => $vDiscVal,
                ];
            }, $variations));

            if ($price === null || $price <= 0) {
                $varPrices = array_filter(array_column($variations, 'price'), fn ($p) => $p !== null && $p > 0);
                if (! empty($varPrices)) {
                    $price = min($varPrices);
                }
            }
        }

        // Media handling (preserving order of existing_images + newly uploaded)
        $existingImages = $this->decodeJsonArray($request->input('existing_images'));
        if (empty($existingImages) && $existing && ! $request->has('existing_images')) {
            $existingImages = $existing->images ?? [];
        }
        $images = $this->mediaService->mergeOrderedImages($request, $existingImages, 'assets/images/listing_images');

        $existingVideos = $this->decodeJsonArray($request->input('existing_videos'));
        if (empty($existingVideos) && $existing && ! $request->has('existing_videos')) {
            $existingVideos = $existing->videos ?? [];
        }
        $uploadedVideos = $this->mediaService->storeVideos($request, 'new_videos', 'assets/videos/listing_videos');
        $videos = array_values(array_merge($existingVideos, $uploadedVideos));

        return [
            'list_type' => $listType,
            'category_id' => $request->filled('category_id') ? (int) $request->input('category_id') : null,
            'sub_category_id' => $request->filled('sub_category_id') ? (int) $request->input('sub_category_id') : null,
            'child_category_id' => $request->filled('child_category_id') ? (int) $request->input('child_category_id') : null,
            'title' => $request->input('title'),
            'description' => $request->input('description'),
            'images' => $images,
            'videos' => $videos,
            'address' => $request->input('address'),
            'country' => $request->input('country'),
            'state' => $request->input('state'),
            'city' => $request->input('city'),
            'area' => $request->input('area'),
            'latitude' => $request->filled('latitude') ? (float) $request->input('latitude') : null,
            'longitude' => $request->filled('longitude') ? (float) $request->input('longitude') : null,
            'map_url' => $request->input('map_url'),
            'price' => $listType === 'normal' ? $price : null,
            'variations' => $listType === 'normal' ? $variations : null,
            'discount_type' => $listType === 'normal' ? $discountType : null,
            'discount_value' => $listType === 'normal' ? $discountValue : null,
            'stock' => $listType === 'normal' && $request->filled('stock') ? (int) $request->input('stock') : null,
            'purchase_mode' => $listType === 'normal' ? ($request->input('purchase_mode') ?: 'whatsapp') : null,
            'minimum_bid' => $listType === 'auction' && $request->filled('minimum_bid')
                ? $this->converter->toPkr((float) $request->input('minimum_bid'), $currency)
                : null,
            'market_price' => $listType === 'auction' && $request->filled('market_price')
                ? $this->converter->toPkr((float) $request->input('market_price'), $currency)
                : null,
            'start_at' => $listType === 'auction' && $request->filled('start_at') ? $request->input('start_at') : null,
            'end_at' => $listType === 'auction' && $request->filled('end_at') ? $request->input('end_at') : null,
            'category_features' => $categoryFeatures,
        ];
    }

    /**
     * @return array<mixed>
     */
    protected function decodeJsonArray(mixed $value): array
    {
        if (is_array($value)) {
            return $value;
        }
        if (is_string($value) && $value !== '') {
            $decoded = json_decode($value, true);

            return is_array($decoded) ? $decoded : [];
        }

        return [];
    }

    protected function rootCategories()
    {
        return Category::query()
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('id')
            ->get(['id', 'name', 'slug', 'image', 'icon']);
    }
}

