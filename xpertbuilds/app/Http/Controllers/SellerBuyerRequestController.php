<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Services\BuyerRequestService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SellerBuyerRequestController extends Controller
{
    public function __construct(
        private readonly BuyerRequestService $buyerRequestService
    ) {}

    public function browse(Request $request)
    {
        $leads = $this->buyerRequestService->openRequestsForBrowse($request->user());

        return Inertia::render('BuyerRequests/Seller/Browse', [
            'leads' => $leads,
        ]);
    }

    public function preferences(Request $request)
    {
        $user = $request->user();
        $preference = $user->sellerBuyerRequestPreference()
            ->with(['categories:id,name,slug', 'locations'])
            ->first();

        $categories = Category::query()
            ->whereNull('parent_id')
            ->whereNull('sub_category_id')
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        return Inertia::render('BuyerRequests/Seller/Preferences', [
            'categories' => $categories,
            'preference' => $preference,
        ]);
    }

    public function savePreferences(Request $request)
    {
        $validated = $request->validate([
            'category_ids' => ['nullable', 'array'],
            'category_ids.*' => ['integer', 'exists:categories,id'],
            'locations' => ['nullable', 'array'],
            'locations.*.location_label' => ['required', 'string', 'max:500'],
            'locations.*.country' => ['nullable', 'string', 'max:120'],
            'locations.*.state' => ['nullable', 'string', 'max:120'],
            'locations.*.city' => ['nullable', 'string', 'max:120'],
            'locations.*.latitude' => ['nullable', 'numeric'],
            'locations.*.longitude' => ['nullable', 'numeric'],
        ]);

        $this->buyerRequestService->saveSellerPreferences(
            $request->user(),
            $validated['category_ids'] ?? [],
            $validated['locations'] ?? []
        );

        return redirect()
            ->route('seller.buyer-request-preferences.edit')
            ->with('success', 'Your alert preferences have been saved!');
    }
}

