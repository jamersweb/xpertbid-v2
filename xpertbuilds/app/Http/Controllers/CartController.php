<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Listing;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CartController extends Controller
{
    public static function resolveListingPricing(Listing $listing, ?string $variationName = null, ?int $userId = null): array
    {
        if ($listing->list_type === 'auction') {
            $wonAmount = (float) ($listing->winning_bid_amount ?: ($listing->bids()->max('bid_amount') ?? $listing->minimum_bid ?? 0));
            return [
                'price' => max(0, $wonAmount),
                'variation_name' => null,
                'stock' => 1,
                'type' => 'auction',
            ];
        }

        $variations = is_array($listing->variations) ? $listing->variations : [];
        if (! empty($variations) && $variationName !== null && $variationName !== '') {
            $matched = collect($variations)->first(
                fn ($v) => strtolower(trim((string) ($v['name'] ?? ''))) === strtolower(trim($variationName))
            );
            if ($matched) {
                $base = (float) ($matched['price'] ?? $listing->price ?? 0);
                $price = self::applyDiscount(
                    $base,
                    $matched['discount_type'] ?? $listing->discount_type,
                    $matched['discount_value'] ?? $listing->discount_value
                );
                $stock = isset($matched['stock']) && $matched['stock'] !== '' ? (int) $matched['stock'] : $listing->stock;
                return [
                    'price' => $price,
                    'variation_name' => (string) ($matched['name'] ?? $variationName),
                    'stock' => $stock,
                    'type' => 'product',
                ];
            }
        }

        $base = (float) ($listing->price ?? 0);
        $price = self::applyDiscount($base, $listing->discount_type, $listing->discount_value);

        return [
            'price' => $price,
            'variation_name' => null,
            'stock' => $listing->stock,
            'type' => 'product',
        ];
    }

    protected static function applyDiscount(float $base, ?string $type, mixed $value): float
    {
        $val = (float) ($value ?? 0);
        if ($base <= 0 || ! $type || $val <= 0) {
            return max(0, $base);
        }
        if ($type === 'percent') {
            $off = min(100, max(0, $val));
            return max(0, round($base * (1 - $off / 100), 2));
        }
        if ($type === 'flat') {
            return max(0, round($base - $val, 2));
        }
        return max(0, $base);
    }

    public static function formatCartItems($rows): array
    {
        return collect($rows)->map(function (Cart $row) {
            $listing = $row->listing;
            if (! $listing) {
                return null;
            }
            $images = is_array($listing->images) ? $listing->images : [];
            return [
                'id' => $row->id,
                'listing_id' => $row->listing_id,
                'variation_name' => $row->variation_name,
                'type' => $row->type,
                'quantity' => (int) $row->quantity,
                'price' => (float) $row->price,
                'title' => $listing->title,
                'slug' => $listing->slug,
                'image' => $images[0] ?? null,
                'stock' => $listing->stock,
                'list_type' => $listing->list_type,
            ];
        })->filter()->values()->all();
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $cartItems = $user
            ? self::formatCartItems(
                Cart::where('user_id', $user->id)->with('listing')->latest('id')->get()
            )
            : [];

        if ($request->wantsJson() || $request->expectsJson()) {
            return response()->json(['cart' => $cartItems]);
        }

        return Inertia::render('Cart/Index', [
            'cart' => $cartItems,
        ]);
    }

    public function add(Request $request)
    {
        $validated = $request->validate([
            'listing_id' => ['required', 'integer', 'exists:listings,id'],
            'variation_name' => ['nullable', 'string', 'max:255'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:999'],
        ]);

        $user = $request->user();
        $listing = Listing::findOrFail((int) $validated['listing_id']);
        $qty = (int) ($validated['quantity'] ?? 1);
        $variationName = $validated['variation_name'] ?? null;

        if ($listing->list_type === 'normal' && $listing->status !== 'active') {
            return $this->errorResponse($request, 'This listing is not available for purchase.');
        }

        if ($listing->list_type === 'auction') {
            if ((int) $listing->winner_id !== (int) $user->id) {
                return $this->errorResponse($request, 'Only the auction winner can checkout this item.');
            }
            $qty = 1;
        }

        $variations = is_array($listing->variations) ? $listing->variations : [];
        if ($listing->list_type === 'normal' && ! empty($variations) && empty($variationName)) {
            return $this->errorResponse($request, 'Please select a variation first.');
        }

        $pricing = self::resolveListingPricing($listing, $variationName, $user->id);

        if ($pricing['stock'] !== null && $pricing['stock'] < $qty) {
            return $this->errorResponse($request, $pricing['stock'] <= 0 ? 'This item is out of stock.' : "Only {$pricing['stock']} left in stock.");
        }

        $existing = Cart::query()
            ->where('user_id', $user->id)
            ->where('listing_id', $listing->id)
            ->where('type', $pricing['type'])
            ->where('variation_name', $pricing['variation_name'])
            ->first();

        if ($existing) {
            $newQty = $listing->list_type === 'auction' ? 1 : ($existing->quantity + $qty);
            if ($pricing['stock'] !== null && $pricing['stock'] < $newQty) {
                return $this->errorResponse($request, "Only {$pricing['stock']} available in stock.");
            }
            $existing->update([
                'quantity' => $newQty,
                'price' => $pricing['price'],
            ]);
        } else {
            Cart::create([
                'user_id' => $user->id,
                'listing_id' => $listing->id,
                'variation_name' => $pricing['variation_name'],
                'type' => $pricing['type'],
                'quantity' => $qty,
                'price' => $pricing['price'],
            ]);
        }

        if ($request->wantsJson() || $request->expectsJson()) {
            $cartItems = self::formatCartItems(
                Cart::where('user_id', $user->id)->with('listing')->latest('id')->get()
            );
            return response()->json([
                'success' => true,
                'message' => 'Added to cart.',
                'cart' => $cartItems,
            ]);
        }

        return redirect()->back(303)->with('success', 'Added to cart.');
    }

    public function update(Request $request, int $id)
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:999'],
        ]);

        $user = $request->user();
        $cartItem = Cart::where('user_id', $user->id)->with('listing')->findOrFail($id);
        $listing = $cartItem->listing;

        if (! $listing) {
            $cartItem->delete();
            return redirect()->back(303)->with('error', 'Listing is no longer available.');
        }

        if ($listing->list_type === 'auction') {
            return redirect()->back(303);
        }

        $pricing = self::resolveListingPricing($listing, $cartItem->variation_name, $user->id);
        $qty = (int) $validated['quantity'];

        if ($pricing['stock'] !== null && $pricing['stock'] < $qty) {
            return $this->errorResponse($request, "Only {$pricing['stock']} available in stock.");
        }

        $cartItem->update([
            'quantity' => $qty,
            'price' => $pricing['price'],
        ]);

        if ($request->wantsJson() || $request->expectsJson()) {
            return response()->json(['success' => true, 'message' => 'Cart updated.']);
        }

        return redirect()->back(303);
    }

    public function remove(Request $request, int $id)
    {
        $user = $request->user();
        Cart::where('user_id', $user->id)->where('id', $id)->delete();

        if ($request->wantsJson() || $request->expectsJson()) {
            return response()->json(['success' => true, 'message' => 'Item removed.']);
        }

        return redirect()->back(303)->with('success', 'Item removed from cart.');
    }

    protected function errorResponse(Request $request, string $message)
    {
        if ($request->wantsJson() || $request->expectsJson()) {
            return response()->json(['message' => $message], 422);
        }
        return redirect()->back(303)->with('error', $message);
    }
}

