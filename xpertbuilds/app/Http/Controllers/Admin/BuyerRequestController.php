<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BuyerRequest;
use App\Models\Conversation;
use App\Services\BuyerRequestService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class BuyerRequestController extends Controller
{
    public function __construct(
        private readonly BuyerRequestService $buyerRequestService
    ) {}

    public function index(Request $request)
    {
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $requests = BuyerRequest::query()
            ->with([
                'user:id,name,email,phone',
                'category:id,name',
            ])
            ->withCount('offers')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('title', 'like', "%{$search}%")
                        ->orWhere('location_label', 'like', "%{$search}%")
                        ->orWhere('city', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/BuyerRequests/Index', [
            'buyerRequests' => $requests,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function show(int $id)
    {
        $buyerRequest = BuyerRequest::query()
            ->with([
                'user:id,name,email,phone,address,country,state,city',
                'category:id,name',
                'subCategory:id,name',
                'childCategory:id,name',
                'images',
                'acceptedOffer.seller:id,name,email,phone',
                'offers' => fn ($q) => $q->with('seller:id,name,email,phone,profile_pic')->latest('id'),
            ])
            ->findOrFail($id);

        $offerIds = $buyerRequest->offers->pluck('id')->all();
        $conversationMap = ! empty($offerIds)
            ? Conversation::query()
                ->whereIn('buyer_request_offer_id', $offerIds)
                ->pluck('id', 'buyer_request_offer_id')
                ->toArray()
            : [];

        $payload = $buyerRequest->toArray();
        $payload['offers'] = collect($payload['offers'] ?? [])->map(function ($offer) use ($conversationMap) {
            $offer['conversation_id'] = $conversationMap[$offer['id']] ?? null;
            return $offer;
        })->values()->all();

        return Inertia::render('Admin/BuyerRequests/Show', [
            'buyerRequest' => $payload,
        ]);
    }

    public function close(int $id)
    {
        $buyerRequest = BuyerRequest::findOrFail($id);
        $this->buyerRequestService->closeRequest($buyerRequest);

        return redirect()
            ->back()
            ->with('success', 'Buyer request closed.');
    }

    public function destroy(int $id)
    {
        $buyerRequest = BuyerRequest::findOrFail($id);
        $buyerRequest->delete();

        return redirect()
            ->route('admin.buyer-requests.index')
            ->with('success', 'Buyer request deleted.');
    }
}

