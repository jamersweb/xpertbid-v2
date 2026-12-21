<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Mail\ListingChangesRejectedMail;
use App\Mail\ListingStatusUpdatedMail;
use App\Services\MsgpkService;
use App\Models\Category;
use App\Models\DynamicField;
use App\Models\Listing;
use App\Models\User;
use App\Services\MediaService;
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
        protected MediaService $mediaService
    ) {}

    public function index(Request $request): Response
    {
        return $this->renderListingTable($request, false);
    }

    public function approvals(Request $request): Response
    {
        return $this->renderListingTable($request, true);
    }

    protected function renderListingTable(Request $request, bool $onlyPending): Response
    {
        $search = trim((string) $request->input('search', ''));
        $listType = trim((string) $request->input('list_type', ''));
        $status = trim((string) $request->input('status', ''));
        $featured = trim((string) $request->input('featured', ''));

        $listings = Listing::query()
            ->with(['user:id,name,email', 'category:id,name'])
            ->when($onlyPending, function ($q) {
                $q->where(function ($sub) {
                    $sub->whereIn('status', ['inactive', 'pending'])
                        ->orWhereNotNull('pending_changes');
                });
            })
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%")
                        ->orWhere('city', 'like', "%{$search}%");
                });
            })
            ->when($listType !== '', fn ($q) => $q->where('list_type', $listType))
            ->when(! $onlyPending && $status !== '', fn ($q) => $q->where('status', $status))
            ->when($featured === '1', fn ($q) => $q->where('is_featured', true))
            ->when($featured === '0', fn ($q) => $q->where('is_featured', false))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Listings/Index', [
            'listings' => $listings,
            'isApprovalsPage' => $onlyPending,
            'filters' => [
                'search' => $search,
                'list_type' => $listType,
                'status' => $status,
                'featured' => $featured,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Listings/Form', [
            'listing' => null,
            'mode' => 'create',
            'users' => $this->selectableUsers(),
            'categories' => $this->categoryTree(),
            'defaultUserId' => Auth::id(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $payload = $this->validateAndBuildPayload($request, null);
        Listing::create($payload);

        return redirect()->route('admin.listings.index')->with('success', 'Listing created successfully.');
    }

    public function show(Listing $listing): Response
    {
        $listing->load([
            'user:id,name,email,phone,role',
            'category:id,name',
            'subCategory:id,name',
            'childCategory:id,name',
            'winner:id,name,email',
        ]);

        $pending = is_array($listing->pending_changes) ? $listing->pending_changes : [];

        $catIds = array_filter([
            $listing->category_id,
            $listing->sub_category_id,
            $listing->child_category_id,
            $pending['category_id'] ?? null,
            $pending['sub_category_id'] ?? null,
            $pending['child_category_id'] ?? null,
        ]);

        $fieldLabels = ! empty($catIds)
            ? DynamicField::query()
                ->whereIn('category_id', $catIds)
                ->pluck('label', 'field_name')
                ->toArray()
            : [];

        $pendingCategoryNames = ! empty($pending)
            ? Category::query()
                ->whereIn('id', array_filter([
                    $pending['category_id'] ?? null,
                    $pending['sub_category_id'] ?? null,
                    $pending['child_category_id'] ?? null,
                ]))
                ->pluck('name', 'id')
                ->toArray()
            : [];

        return Inertia::render('Admin/Listings/Show', [
            'listing' => $listing,
            'fieldLabels' => $fieldLabels,
            'pendingCategoryNames' => $pendingCategoryNames,
        ]);
    }

    public function edit(Listing $listing): Response
    {
        $listing->load(['user:id,name,email,phone', 'category:id,name', 'subCategory:id,name', 'childCategory:id,name', 'winner:id,name,email']);

        return Inertia::render('Admin/Listings/Form', [
            'listing' => $listing,
            'mode' => 'edit',
            'users' => $this->selectableUsers(),
            'categories' => $this->categoryTree(),
            'defaultUserId' => $listing->user_id,
        ]);
    }

    public function update(Request $request, Listing $listing): RedirectResponse
    {
        $payload = $this->validateAndBuildPayload($request, $listing);
        $listing->update($payload);

        return redirect()->route('admin.listings.index')->with('success', 'Listing updated successfully.');
    }

    public function approve(Listing $listing): RedirectResponse
    {
        $listing->update(['status' => 'active']);
        $this->notifySellerStatus($listing, 'approved');

        return back()->with('success', 'Listing approved and activated.');
    }

    public function reject(Listing $listing): RedirectResponse
    {
        $listing->update(['status' => 'rejected']);
        $this->notifySellerStatus($listing, 'rejected');

        return back()->with('success', 'Listing has been rejected.');
    }

    public function approveChanges(Listing $listing): RedirectResponse
    {
        $pending = $listing->pending_changes;
        if (! is_array($pending) || empty($pending)) {
            return back()->with('error', 'No pending changes found for this listing.');
        }

        $listing->update([
            ...$pending,
            'og_image' => $pending['images'][0] ?? $listing->og_image,
            'pending_changes' => null,
            'pending_changes_at' => null,
        ]);

        $this->notifySellerStatus($listing, 'changes_approved');

        return back()->with('success', 'Pending changes approved and applied to the live listing.');
    }

    protected function notifySellerStatus(Listing $listing, string $decision): void
    {
        $listing->loadMissing('user:id,name,email,phone');

        if ($listing->user?->email) {
            try {
                Mail::to($listing->user->email)->send(new ListingStatusUpdatedMail($listing, $decision));
            } catch (\Throwable $e) {
                Log::warning('ListingStatusUpdatedMail failed', ['listing_id' => $listing->id, 'error' => $e->getMessage()]);
            }
        }

        $msgpk = app(MsgpkService::class);
        if ($listing->user?->phone && $msgpk->isConfigured()) {
            $text = match ($decision) {
                'approved' => "Your listing \"{$listing->title}\" is now LIVE on XpertBuilds!",
                'changes_approved' => "Your updates for \"{$listing->title}\" have been approved and are now live on XpertBuilds.",
                default => "Your listing \"{$listing->title}\" was not approved. Please review it in My Listings.",
            };
            $msgpk->sendWhatsApp($listing->user->phone, $text);
        }
    }

    public function rejectChanges(Request $request, Listing $listing): RedirectResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $listing->loadMissing('user:id,name,email');
        $listing->update([
            'pending_changes' => null,
            'pending_changes_at' => null,
        ]);

        if ($listing->user?->email) {
            try {
                Mail::to($listing->user->email)->send(
                    new ListingChangesRejectedMail($listing, $validated['reason'] ?? null)
                );
            } catch (\Throwable $e) {
                Log::warning('Failed to send listing changes rejected email', [
                    'listing_id' => $listing->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return back()->with('success', 'Pending changes rejected and seller notified via email. Live listing remains active.');
    }

    public function toggleFeatured(Listing $listing): RedirectResponse
    {
        $listing->update(['is_featured' => ! $listing->is_featured]);

        return back()->with('success', 'Featured status updated.');
    }

    public function destroy(Request $request, Listing $listing): RedirectResponse
    {
        $listing->delete();

        $previousPath = parse_url(url()->previous(), PHP_URL_PATH) ?? '';
        if (in_array(rtrim($previousPath, '/'), ['/admin/listings', '/admin/listings/approvals'], true)) {
            return back()->with('success', 'Listing deleted.');
        }

        return redirect()->route('admin.listings.index')->with('success', 'Listing deleted.');
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateAndBuildPayload(Request $request, ?Listing $existing): array
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'list_type' => ['required', 'in:normal,auction'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'sub_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'child_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', 'in:inactive,active,awarded,closed,cancelled'],
            'is_featured' => ['boolean'],

            // Location
            'address' => ['nullable', 'string', 'max:500'],
            'country' => ['nullable', 'string', 'max:120'],
            'state' => ['nullable', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:120'],
            'area' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric'],
            'longitude' => ['nullable', 'numeric'],
            'map_url' => ['nullable', 'string', 'max:1000'],

            // Normal fields (PKR)
            'price' => ['nullable', 'numeric', 'min:0'],
            'discount_type' => ['nullable', 'in:percent,flat'],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'purchase_mode' => ['required_if:list_type,normal', 'nullable', 'in:whatsapp,checkout'],

            // Auction fields (PKR)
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
            'winner_id' => ['nullable', 'integer', 'exists:users,id'],

            // Media
            'new_images' => ['nullable', 'array', 'max:'.MediaService::MAX_IMAGES_COUNT],
            'new_images.*' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:'.MediaService::MAX_IMAGE_KB],
            'new_videos' => ['nullable', 'array', 'max:'.MediaService::MAX_VIDEOS_COUNT],
            'new_videos.*' => ['nullable', 'file', 'mimes:mp4,webm,mov', 'max:'.MediaService::MAX_VIDEO_KB],

            // SEO
            'slug' => [
                'nullable',
                'string',
                'max:255',
                $existing
                    ? Rule::unique('listings', 'slug')->ignore($existing->id)
                    : Rule::unique('listings', 'slug'),
            ],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string'],
            'canonical_url' => ['nullable', 'string', 'max:500'],
            'schema_markup' => ['nullable', 'string'],
            'og_image' => ['nullable', 'string', 'max:500'],
            'seo_keywords' => ['nullable', 'string', 'max:500'],
            'robots' => ['nullable', 'string', 'max:60'],
        ]);

        $listType = $validated['list_type'];
        $variations = $this->decodeJsonArray($request->input('variations'));
        $categoryFeatures = $this->decodeJsonArray($request->input('category_features'));

        $existingImages = $this->decodeJsonArray($request->input('existing_images'));
        if (empty($existingImages) && $existing && ! $request->has('existing_images')) {
            $existingImages = $existing->images ?? [];
        }
        $images = $this->mediaService->mergeOrderedImages($request, $existingImages, 'assets/images/listing_images');

        $existingVideos = $this->decodeJsonArray($request->input('existing_videos'));
        if (empty($existingVideos) && $existing && ! $request->has('existing_videos')) {
            $existingVideos = $existing->videos ?? [];
        }
        $videos = array_values(array_merge(
            $existingVideos,
            $this->mediaService->storeVideos($request, 'new_videos', 'assets/videos/listing_videos')
        ));

        if (empty($images) && empty($videos)) {
            throw ValidationException::withMessages([
                'media' => 'Please upload at least 1 image or 1 video.',
            ]);
        }

        $slug = trim((string) ($validated['slug'] ?? ''));
        if ($slug !== '') {
            $slug = Str::slug($slug);
        } elseif ($existing) {
            $slug = $existing->slug;
        } else {
            $base = Str::slug($validated['title']) ?: 'listing';
            $slug = $base;
            $counter = 1;
            while (Listing::withTrashed()->where('slug', $slug)->exists()) {
                $slug = $base.'-'.$counter++;
            }
        }

        return [
            'user_id' => (int) $validated['user_id'],
            'list_type' => $listType,
            'category_id' => (int) $validated['category_id'],
            'sub_category_id' => ! empty($validated['sub_category_id']) ? (int) $validated['sub_category_id'] : null,
            'child_category_id' => ! empty($validated['child_category_id']) ? (int) $validated['child_category_id'] : null,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'images' => $images,
            'videos' => $videos,
            'status' => $validated['status'],
            'is_featured' => (bool) ($validated['is_featured'] ?? false),
            'address' => $validated['address'] ?? null,
            'country' => $validated['country'] ?? null,
            'state' => $validated['state'] ?? null,
            'city' => $validated['city'] ?? null,
            'area' => $validated['area'] ?? null,
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
            'map_url' => $validated['map_url'] ?? null,
            'price' => $listType === 'normal' && isset($validated['price']) ? (float) $validated['price'] : null,
            'variations' => $listType === 'normal' ? $variations : null,
            'discount_type' => $listType === 'normal' ? ($validated['discount_type'] ?: null) : null,
            'discount_value' => $listType === 'normal' && isset($validated['discount_value']) ? (float) $validated['discount_value'] : null,
            'stock' => $listType === 'normal' && isset($validated['stock']) ? (int) $validated['stock'] : null,
            'purchase_mode' => $listType === 'normal' ? ($validated['purchase_mode'] ?: 'whatsapp') : null,
            'minimum_bid' => $listType === 'auction' && isset($validated['minimum_bid']) ? (float) $validated['minimum_bid'] : null,
            'market_price' => $listType === 'auction' && isset($validated['market_price']) ? (float) $validated['market_price'] : null,
            'start_at' => $listType === 'auction' ? ($validated['start_at'] ?? null) : null,
            'end_at' => $listType === 'auction' ? ($validated['end_at'] ?? null) : null,
            'winner_id' => $listType === 'auction' ? ($validated['winner_id'] ?? null) : null,
            'category_features' => $categoryFeatures,
            'slug' => $slug,
            'meta_title' => $validated['meta_title'] ?: $validated['title'],
            'meta_description' => $validated['meta_description'] ?? null,
            'canonical_url' => $validated['canonical_url'] ?? null,
            'schema_markup' => $validated['schema_markup'] ?? null,
            'og_image' => $validated['og_image'] ?: ($images[0] ?? null),
            'seo_keywords' => $validated['seo_keywords'] ?? null,
            'robots' => $validated['robots'] ?: 'index,follow',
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

    protected function selectableUsers()
    {
        return User::query()
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone', 'role']);
    }

    protected function categoryTree()
    {
        return Category::with('subCategories.childCategories')
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'parent_id', 'sub_category_id']);
    }
}
