<?php

namespace App\Http\Controllers;

use App\Mail\FeaturedListingMail;
use App\Mail\OrderPlacedMail;
use App\Mail\SellerOrderNotificationMail;
use App\Models\Cart;
use App\Models\Listing;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CheckoutController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $directAuctionItem = null;
        $directFeaturedItem = null;

        // Direct checkout for featuring/promoting a listing (?direct=featured&listing_id=...&duration=...)
        if ($request->input('direct') === 'featured' && $request->filled('listing_id')) {
            $listing = Listing::findOrFail((int) $request->input('listing_id'));
            if (! $user || (int) $listing->user_id !== (int) $user->id) {
                return redirect()->route('my-listings')->with('error', 'You are not authorized to promote this listing.');
            }
            if ($listing->status !== 'active') {
                return redirect()->route('my-listings')->with('error', 'Only active listings can be featured.');
            }
            $duration = in_array((int) $request->input('duration', 7), [7, 15, 30], true)
                ? (int) $request->input('duration', 7)
                : 7;
            $images = is_array($listing->images) ? $listing->images : [];
            $directFeaturedItem = [
                'id' => 'promotion-' . $listing->id,
                'listing_id' => $listing->id,
                'variation_name' => "{$duration} Days Featured Promotion",
                'type' => 'promotion',
                'duration' => $duration,
                'quantity' => 1,
                'price' => 0,
                'title' => "Promote: {$listing->title} ({$duration} Days)",
                'slug' => $listing->slug,
                'image' => $images[0] ?? null,
                'stock' => 1,
                'list_type' => $listing->list_type,
            ];
        }

        // Direct checkout for a won auction (?auction_id=...)
        if (! $directFeaturedItem && $request->filled('auction_id')) {
            $auction = Listing::findOrFail((int) $request->input('auction_id'));
            if (! $user || (int) $auction->winner_id !== (int) $user->id || $auction->list_type !== 'auction') {
                return redirect()->route('home')->with('error', 'You are not authorized to checkout this auction.');
            }
            $pricing = CartController::resolveListingPricing($auction, null, $user->id);
            $images = is_array($auction->images) ? $auction->images : [];
            $directAuctionItem = [
                'id' => 'auction-' . $auction->id,
                'listing_id' => $auction->id,
                'variation_name' => null,
                'type' => 'auction',
                'quantity' => 1,
                'price' => $pricing['price'],
                'title' => $auction->title,
                'slug' => $auction->slug,
                'image' => $images[0] ?? null,
                'stock' => 1,
                'list_type' => 'auction',
            ];
        }

        $cartItems = [];
        if ($directFeaturedItem) {
            $cartItems = [$directFeaturedItem];
        } elseif ($directAuctionItem) {
            $cartItems = [$directAuctionItem];
        } elseif ($user) {
            $cartItems = CartController::formatCartItems(
                Cart::where('user_id', $user->id)->with('listing')->latest('id')->get()
            );
            if (empty($cartItems)) {
                return redirect()->route('cart.index')->with('info', 'Your cart is empty.');
            }
        }

        return Inertia::render('Checkout/Index', [
            'cartItems' => $cartItems,
            'isDirectAuction' => (bool) $directAuctionItem,
            'isDirectPromotion' => (bool) $directFeaturedItem,
            'prefill' => $user ? [
                'name' => $user->name ?? '',
                'email' => $user->email ?? '',
                'phone' => $user->phone ?? '',
                'address' => $user->address ?? '',
                'city' => $user->city ?? '',
                'state' => $user->state ?? '',
                'country' => $user->country ?? '',
            ] : null,
        ]);
    }

    public function processCheckout(Request $request)
    {
        $payload = $request->all();
        if ($request->filled('order_data')) {
            $decoded = json_decode((string) $request->input('order_data'), true);
            if (is_array($decoded)) {
                $payload = array_merge($payload, $decoded);
            }
        }

        $validator = validator($payload, [
            'items' => ['required', 'array', 'min:1'],
            'items.*.listing_id' => ['required', 'integer', 'exists:listings,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'items.*.variation_name' => ['nullable', 'string', 'max:255'],
            'items.*.type' => ['nullable', 'string', 'in:product,auction,promotion'],
            'items.*.duration' => ['nullable', 'integer', 'in:7,15,30'],
            'payment_method' => ['required', 'in:cod,bank_transfer'],
            'billing_name' => ['required', 'string', 'max:255'],
            'billing_email' => ['required', 'email', 'max:255'],
            'billing_phone' => ['required', 'string', 'min:7', 'max:40'],
            'billing_address_line1' => ['required', 'string', 'max:500'],
            'billing_address_line2' => ['nullable', 'string', 'max:500'],
            'billing_city' => ['required', 'string', 'max:120'],
            'billing_state' => ['nullable', 'string', 'max:120'],
            'billing_postal_code' => ['nullable', 'string', 'max:30'],
            'billing_country' => ['required', 'string', 'max:120'],
            'same_as_billing' => ['nullable', 'boolean'],
            'shipping_name' => ['nullable', 'string', 'max:255'],
            'shipping_email' => ['nullable', 'email', 'max:255'],
            'shipping_phone' => ['nullable', 'string', 'max:40'],
            'shipping_address_line1' => ['nullable', 'string', 'max:500'],
            'shipping_address_line2' => ['nullable', 'string', 'max:500'],
            'shipping_city' => ['nullable', 'string', 'max:120'],
            'shipping_state' => ['nullable', 'string', 'max:120'],
            'shipping_postal_code' => ['nullable', 'string', 'max:30'],
            'shipping_country' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:1500'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        if ($data['payment_method'] === 'bank_transfer' && ! $request->hasFile('receipt_image')) {
            return response()->json([
                'message' => 'Please upload your bank transfer receipt image.',
            ], 422);
        }

        if ($request->hasFile('receipt_image')) {
            $request->validate([
                'receipt_image' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            ]);
        }

        $user = $request->user();

        $receiptPath = null;
        if ($request->hasFile('receipt_image')) {
            $dir = public_path('assets/images/receipts');
            if (! File::exists($dir)) {
                File::makeDirectory($dir, 0755, true);
            }
            $file = $request->file('receipt_image');
            $filename = 'rcpt_' . time() . '_' . Str::random(8) . '.' . $file->getClientOriginalExtension();
            $file->move($dir, $filename);
            $receiptPath = 'assets/images/receipts/' . $filename;
        }

        $sameAsBilling = (bool) ($data['same_as_billing'] ?? true);

        $order = DB::transaction(function () use ($data, $user, $receiptPath, $sameAsBilling) {
            $computedSubtotal = 0;
            $preparedItems = [];
            $hasPromotion = false;

            foreach ($data['items'] as $rawItem) {
                $listing = Listing::lockForUpdate()->findOrFail((int) $rawItem['listing_id']);
                $qty = (int) $rawItem['quantity'];
                $variationName = $rawItem['variation_name'] ?? null;

                if (($rawItem['type'] ?? null) === 'promotion') {
                    if (! $user || (int) $listing->user_id !== (int) $user->id) {
                        throw ValidationException::withMessages([
                            'items' => "You are not authorized to promote \"{$listing->title}\".",
                        ]);
                    }
                    if ($listing->status !== 'active') {
                        throw ValidationException::withMessages([
                            'items' => "Only active listings can be featured.",
                        ]);
                    }
                    $duration = in_array((int) ($rawItem['duration'] ?? 7), [7, 15, 30], true)
                        ? (int) ($rawItem['duration'] ?? 7)
                        : 7;

                    $listing->is_featured = true;
                    $listing->featured_until = now()->addDays($duration);
                    $listing->save();

                    $hasPromotion = true;
                    $preparedItems[] = [
                        'listing_id' => $listing->id,
                        'variation_name' => "{$duration} Days Featured Promotion",
                        'type' => 'promotion',
                        'quantity' => 1,
                        'price' => 0,
                        'subtotal' => 0,
                    ];
                    continue;
                }

                if ($listing->list_type === 'auction') {
                    if (! $user || (int) $listing->winner_id !== (int) $user->id) {
                        throw ValidationException::withMessages([
                            'items' => "You are not authorized to checkout auction \"{$listing->title}\".",
                        ]);
                    }
                    $qty = 1;
                } else {
                    if ($listing->status !== 'active') {
                        throw ValidationException::withMessages([
                            'items' => "\"{$listing->title}\" is no longer available.",
                        ]);
                    }
                }

                $pricing = CartController::resolveListingPricing($listing, $variationName, $user?->id);

                if ($listing->list_type === 'normal' && $pricing['stock'] !== null) {
                    if ($pricing['stock'] < $qty) {
                        throw ValidationException::withMessages([
                            'items' => $pricing['stock'] <= 0
                                ? "\"{$listing->title}\" is out of stock."
                                : "Only {$pricing['stock']} left in stock for \"{$listing->title}\".",
                        ]);
                    }

                    // Decrement stock on listing (and variation if applicable)
                    if ($pricing['variation_name'] && is_array($listing->variations)) {
                        $updatedVars = collect($listing->variations)->map(function ($v) use ($pricing, $qty) {
                            if (strtolower(trim((string) ($v['name'] ?? ''))) === strtolower(trim($pricing['variation_name'])) && isset($v['stock']) && $v['stock'] !== '') {
                                $v['stock'] = max(0, (int) $v['stock'] - $qty);
                            }
                            return $v;
                        })->all();
                        $listing->variations = $updatedVars;
                    }
                    if ($listing->stock !== null) {
                        $listing->stock = max(0, (int) $listing->stock - $qty);
                    }
                    $listing->save();
                }

                $lineSubtotal = round($pricing['price'] * $qty, 2);
                $computedSubtotal += $lineSubtotal;

                $preparedItems[] = [
                    'listing_id' => $listing->id,
                    'variation_name' => $pricing['variation_name'],
                    'type' => $pricing['type'],
                    'quantity' => $qty,
                    'price' => $pricing['price'],
                    'subtotal' => $lineSubtotal,
                ];
            }

            $tax = 0;
            $shippingCost = 0;
            $total = round($computedSubtotal + $tax + $shippingCost, 2);

            $orderModel = Order::create([
                'user_id' => $user?->id,
                'order_number' => Order::generateOrderNumber(),
                'guest_token' => Str::random(40),
                'billing_name' => $data['billing_name'],
                'billing_email' => $data['billing_email'],
                'billing_phone' => $data['billing_phone'],
                'billing_address_line1' => $data['billing_address_line1'],
                'billing_address_line2' => $data['billing_address_line2'] ?? null,
                'billing_city' => $data['billing_city'],
                'billing_state' => $data['billing_state'] ?? null,
                'billing_postal_code' => $data['billing_postal_code'] ?? null,
                'billing_country' => $data['billing_country'],
                'shipping_name' => $sameAsBilling ? $data['billing_name'] : ($data['shipping_name'] ?: $data['billing_name']),
                'shipping_email' => $sameAsBilling ? $data['billing_email'] : ($data['shipping_email'] ?: $data['billing_email']),
                'shipping_phone' => $sameAsBilling ? $data['billing_phone'] : ($data['shipping_phone'] ?: $data['billing_phone']),
                'shipping_address_line1' => $sameAsBilling ? $data['billing_address_line1'] : ($data['shipping_address_line1'] ?: $data['billing_address_line1']),
                'shipping_address_line2' => $sameAsBilling ? ($data['billing_address_line2'] ?? null) : ($data['shipping_address_line2'] ?? null),
                'shipping_city' => $sameAsBilling ? $data['billing_city'] : ($data['shipping_city'] ?: $data['billing_city']),
                'shipping_state' => $sameAsBilling ? ($data['billing_state'] ?? null) : ($data['shipping_state'] ?? null),
                'shipping_postal_code' => $sameAsBilling ? ($data['billing_postal_code'] ?? null) : ($data['shipping_postal_code'] ?? null),
                'shipping_country' => $sameAsBilling ? $data['billing_country'] : ($data['shipping_country'] ?: $data['billing_country']),
                'subtotal' => $computedSubtotal,
                'tax' => $tax,
                'shipping_cost' => $shippingCost,
                'total' => $total,
                'payment_method' => $data['payment_method'],
                'payment_status' => ($hasPromotion && $total == 0) ? 'paid' : 'pending',
                'receipt_image' => $receiptPath,
                'status' => ($hasPromotion && $total == 0) ? 'completed' : 'pending',
                'is_promotion' => $hasPromotion,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($preparedItems as $item) {
                $orderModel->items()->create($item);
            }

            if ($user && ! $hasPromotion) {
                Cart::where('user_id', $user->id)->delete();
            }

            return $orderModel->load('items.listing');
        });

        $trackUrl = route('orders.show', [
            'orderNumber' => $order->order_number,
            'token' => $order->guest_token,
        ]);

        try {
            Mail::to($order->billing_email)->send(new OrderPlacedMail($order, $trackUrl));
        } catch (\Throwable $e) {
            Log::warning('Order confirmation email failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
        }

        $order->loadMissing('items.listing.user:id,name,email');

        if ($order->is_promotion) {
            foreach ($order->items as $item) {
                if ($item->type === 'promotion' && $item->listing) {
                    $days = 7;
                    if (preg_match('/(\d+)\s*Days/i', (string) $item->variation_name, $m)) {
                        $days = (int) $m[1];
                    }
                    try {
                        Mail::to($order->billing_email)->send(new FeaturedListingMail($item->listing, $order, $days));
                    } catch (\Throwable $e) {
                        Log::warning('FeaturedListingMail failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
                    }
                }
            }
        } else {
            $itemsBySeller = $order->items
                ->filter(fn ($it) => $it->listing?->user?->email)
                ->groupBy(fn ($it) => $it->listing->user_id);

            foreach ($itemsBySeller as $sellerItems) {
                $seller = $sellerItems->first()->listing->user;
                try {
                    Mail::to($seller->email)->send(new SellerOrderNotificationMail($order, $seller, $sellerItems));
                } catch (\Throwable $e) {
                    Log::warning('SellerOrderNotificationMail failed', [
                        'order_id' => $order->id,
                        'seller_id' => $seller->id,
                        'error' => $e->getMessage(),
                    ]);
                }
            }
        }

        return response()->json([
            'success' => true,
            'order_number' => $order->order_number,
            'redirect_url' => $user
                ? route('orders.show', ['orderNumber' => $order->order_number])
                : $trackUrl,
        ]);
    }

    public function myOrders(Request $request)
    {
        $orders = Order::query()
            ->where('user_id', $request->user()->id)
            ->with(['items.listing:id,title,slug,images,list_type'])
            ->latest('id')
            ->paginate(10);

        return Inertia::render('Orders/Index', [
            'orders' => $orders,
        ]);
    }

    public function show(Request $request, string $orderNumber)
    {
        $order = Order::query()
            ->where('order_number', $orderNumber)
            ->with(['items.listing:id,title,slug,images,list_type'])
            ->firstOrFail();

        $user = $request->user();
        $token = (string) $request->query('token', '');

        $isOwner = $user && $order->user_id && (int) $user->id === (int) $order->user_id;
        $hasValidToken = $order->guest_token && hash_equals($order->guest_token, $token);

        if (! $isOwner && ! $hasValidToken) {
            if (! $user) {
                return redirect()->route('orders.track')->with('error', 'Please enter your order number and email to view this order.');
            }
            abort(403, 'Unauthorized to view this order.');
        }

        return Inertia::render('Orders/Show', [
            'order' => $order,
            'isGuestView' => ! $isOwner,
        ]);
    }

    public function trackForm()
    {
        return Inertia::render('Orders/Track');
    }

    public function trackLookup(Request $request)
    {
        $validated = $request->validate([
            'order_number' => ['required', 'string', 'max:64'],
            'billing_email' => ['required', 'email', 'max:255'],
        ]);

        $order = Order::query()
            ->where('order_number', trim($validated['order_number']))
            ->whereRaw('LOWER(billing_email) = ?', [strtolower(trim($validated['billing_email']))])
            ->first();

        if (! $order) {
            return redirect()
                ->back()
                ->withInput()
                ->withErrors(['order_number' => 'No order found matching that Order Number and Email.']);
        }

        if (! $order->guest_token) {
            $order->update(['guest_token' => Str::random(40)]);
        }

        return redirect()->route('orders.show', [
            'orderNumber' => $order->order_number,
            'token' => $order->guest_token,
        ]);
    }
}
