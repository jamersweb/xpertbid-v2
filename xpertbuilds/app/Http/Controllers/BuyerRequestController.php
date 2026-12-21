<?php

namespace App\Http\Controllers;

use App\Models\BuyerRequest;
use App\Models\BuyerRequestOffer;
use App\Models\Category;
use App\Services\BuyerRequestService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class BuyerRequestController extends Controller
{
    public function __construct(
        private readonly BuyerRequestService $buyerRequestService
    ) {}

    public function index(Request $request)
    {
        $user = $request->user();

        $requests = BuyerRequest::query()
            ->where('user_id', $user->id)
            ->with([
                'category:id,name,slug',
                'subCategory:id,name,slug',
                'childCategory:id,name,slug',
                'images',
                'acceptedOffer.seller:id,name,profile_pic',
            ])
            ->withCount([
                'offers',
                'offers as pending_offers_count' => fn ($q) => $q->where('status', BuyerRequestOffer::STATUS_PENDING),
            ])
            ->latest('id')
            ->get();

        return Inertia::render('BuyerRequests/Index', [
            'buyerRequests' => $requests,
        ]);
    }

    public function create()
    {
        Gate::authorize('create', BuyerRequest::class);

        $categories = Category::query()
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->with([
                'subCategories' => fn ($q) => $q->orderBy('name')->with([
                    'childCategories' => fn ($cq) => $cq->orderBy('name'),
                ]),
            ])
            ->orderBy('name')
            ->get();

        return Inertia::render('BuyerRequests/Create', [
            'categories' => $categories,
        ]);
    }

    public function store(Request $request)
    {
        Gate::authorize('create', BuyerRequest::class);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:10000'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'sub_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'child_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'location_label' => ['nullable', 'string', 'max:500'],
            'country' => ['nullable', 'string', 'max:120'],
            'state' => ['nullable', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:120'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'latitude' => ['nullable', 'numeric'],
            'longitude' => ['nullable', 'numeric'],
            'images' => ['nullable', 'array', 'max:8'],
            'images.*' => ['image', 'mimes:jpeg,jpg,png,webp,gif', 'max:10240'],
        ]);

        $buyerRequest = $this->buyerRequestService->createRequest(
            $request->user(),
            $validated,
            $request->file('images', [])
        );

        return redirect()
            ->route('buyer-requests.show', $buyerRequest->slug)
            ->with('success', 'Your buyer request has been posted!');
    }

    public function show(Request $request, BuyerRequest $buyerRequest)
    {
        Gate::authorize('view', $buyerRequest);

        $user = $request->user();
        $isOwner = $user && (int) $user->id === (int) $buyerRequest->user_id;

        $buyerRequest->load([
            'user:id,name,profile_pic',
            'category:id,name,slug',
            'subCategory:id,name,slug',
            'childCategory:id,name,slug',
            'images',
            'acceptedOffer.seller:id,name,profile_pic',
            'offers' => function ($q) {
                $q->with('seller:id,name,profile_pic')
                    ->orderByRaw("FIELD(status, 'accepted', 'pending', 'rejected', 'withdrawn')")
                    ->orderBy('price');
            },
        ]);

        // Hide exact address / coordinates from non-owners
        $payload = $buyerRequest->toArray();
        if (! $isOwner) {
            unset($payload['location_label'], $payload['state'], $payload['latitude'], $payload['longitude']);
        }

        $myOffer = $user
            ? $buyerRequest->offers->firstWhere('seller_id', $user->id)
            : null;

        return Inertia::render('BuyerRequests/Show', [
            'buyerRequest' => $payload,
            'isOwner' => $isOwner,
            'myOffer' => $myOffer,
            'canOffer' => BooleanVal($user && ! $isOwner && $buyerRequest->isOpen()),
        ]);
    }

    public function edit(BuyerRequest $buyerRequest)
    {
        Gate::authorize('update', $buyerRequest);

        $buyerRequest->load('images');

        $categories = Category::query()
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->with([
                'subCategories' => fn ($q) => $q->orderBy('name')->with([
                    'childCategories' => fn ($cq) => $cq->orderBy('name'),
                ]),
            ])
            ->orderBy('name')
            ->get();

        return Inertia::render('BuyerRequests/Edit', [
            'buyerRequest' => $buyerRequest,
            'categories' => $categories,
        ]);
    }

    public function update(Request $request, BuyerRequest $buyerRequest)
    {
        Gate::authorize('update', $buyerRequest);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:10000'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'sub_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'child_category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'location_label' => ['nullable', 'string', 'max:500'],
            'country' => ['nullable', 'string', 'max:120'],
            'state' => ['nullable', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:120'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'latitude' => ['nullable', 'numeric'],
            'longitude' => ['nullable', 'numeric'],
            'images' => ['nullable', 'array', 'max:8'],
            'images.*' => ['image', 'mimes:jpeg,jpg,png,webp,gif', 'max:10240'],
            'remove_image_ids' => ['nullable', 'array'],
            'remove_image_ids.*' => ['integer'],
        ]);

        $updated = $this->buyerRequestService->updateRequest(
            $buyerRequest,
            $validated,
            $request->file('images', []),
            $validated['remove_image_ids'] ?? []
        );

        return redirect()
            ->route('buyer-requests.show', $updated->slug)
            ->with('success', 'Buyer request updated successfully.');
    }

    public function close(BuyerRequest $buyerRequest)
    {
        Gate::authorize('close', $buyerRequest);

        $this->buyerRequestService->closeRequest($buyerRequest);

        return redirect()
            ->route('buyer-requests.show', $buyerRequest->slug)
            ->with('success', 'Buyer request has been closed.');
    }

    public function storeOffer(Request $request, BuyerRequest $buyerRequest)
    {
        Gate::authorize('create', BuyerRequestOffer::class);

        $validated = $request->validate([
            'price' => ['required', 'numeric', 'min:1'],
            'message' => ['nullable', 'string', 'max:2000'],
        ]);

        $this->buyerRequestService->submitOffer($request->user(), $buyerRequest, $validated);

        return redirect()
            ->route('buyer-requests.show', $buyerRequest->slug)
            ->with('success', 'Your offer has been submitted!');
    }

    public function updateOffer(Request $request, BuyerRequestOffer $offer)
    {
        Gate::authorize('update', $offer);

        $validated = $request->validate([
            'price' => ['required', 'numeric', 'min:1'],
            'message' => ['nullable', 'string', 'max:2000'],
        ]);

        $updated = $this->buyerRequestService->updateOffer($offer, $validated);

        return redirect()
            ->route('buyer-requests.show', $updated->buyerRequest->slug)
            ->with('success', 'Your offer has been updated.');
    }

    public function destroyOffer(BuyerRequestOffer $offer)
    {
        Gate::authorize('delete', $offer);

        $slug = $offer->buyerRequest->slug;
        $this->buyerRequestService->withdrawOffer($offer);

        return redirect()
            ->route('buyer-requests.show', $slug)
            ->with('success', 'Your offer has been withdrawn.');
    }

    public function acceptOffer(BuyerRequest $buyerRequest, BuyerRequestOffer $offer)
    {
        Gate::authorize('acceptOffer', $buyerRequest);
        abort_unless((int) $offer->buyer_request_id === (int) $buyerRequest->id, 404);

        $this->buyerRequestService->acceptOffer($buyerRequest, $offer);

        return redirect()
            ->route('buyer-requests.show', $buyerRequest->slug)
            ->with('success', 'Offer accepted! You can now coordinate via Chat or WhatsApp.');
    }

    public function rejectOffer(BuyerRequest $buyerRequest, BuyerRequestOffer $offer)
    {
        Gate::authorize('rejectOffer', $buyerRequest);
        abort_unless((int) $offer->buyer_request_id === (int) $buyerRequest->id, 404);

        $this->buyerRequestService->rejectOffer($buyerRequest, $offer);

        return redirect()
            ->route('buyer-requests.show', $buyerRequest->slug)
            ->with('success', 'Offer declined.');
    }
}

function BooleanVal(mixed $val): bool
{
    return (bool) $val;
}

