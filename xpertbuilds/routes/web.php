<?php

use App\Http\Controllers\Admin\BidController as AdminBidController;
use App\Http\Controllers\Admin\BlogController as AdminBlogController;
use App\Http\Controllers\Admin\BuyerRequestAlertLogController as AdminBuyerRequestAlertLogController;
use App\Http\Controllers\Admin\BuyerRequestController as AdminBuyerRequestController;
use App\Http\Controllers\Admin\BuyerRequestOfferController as AdminBuyerRequestOfferController;
use App\Http\Controllers\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Admin\ChatController as AdminChatController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\DynamicFieldController as AdminDynamicFieldController;
use App\Http\Controllers\Admin\ListingController as AdminListingController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\RoleController as AdminRoleController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\ChatController as ApiChatController;
use App\Http\Controllers\Auth\SsoClientController;
use App\Http\Controllers\BidController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\BuyerRequestController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\ChatController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\FavoritesController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\MarketplaceController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SellerBuyerRequestController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $baseQuery = fn () => \App\Models\Listing::query()
        ->where('status', 'active')
        ->with([
            'user:id,name,profile_pic',
            'category:id,name,slug',
        ])
        ->withCount('bids')
        ->withMax('bids', 'bid_amount');

    $featuredListings = $baseQuery()
        ->where('is_featured', true)
        ->inRandomOrder()
        ->take(12)
        ->get();

    if ($featuredListings->isEmpty()) {
        $featuredListings = $baseQuery()->latest('id')->take(12)->get();
    }

    // Main categories (parent_id null, sub_category_id null) + Sub-categories (parent_id not null, sub_category_id null)
    $mainCategories = \App\Models\Category::query()
        ->whereNull('parent_id')
        ->whereNull('sub_category_id')
        ->get(['id', 'name', 'slug'])
        ->map(fn ($cat) => [
            'id' => $cat->id,
            'name' => $cat->name,
            'slug' => $cat->slug,
            'is_sub' => false,
        ]);

    $subCategories = \App\Models\Category::query()
        ->whereNotNull('parent_id')
        ->whereNull('sub_category_id')
        ->get(['id', 'name', 'slug'])
        ->map(fn ($cat) => [
            'id' => $cat->id,
            'name' => $cat->name,
            'slug' => $cat->slug,
            'is_sub' => true,
        ]);

    // Mix main categories & sub-categories randomly, keeping 7 non-empty sections (+ 1 Featured = 8 total sections)
    $candidateCategories = $mainCategories->concat($subCategories)->shuffle();

    $categorySections = collect();
    foreach ($candidateCategories as $cat) {
        if ($categorySections->count() >= 7) {
            break;
        }

        $items = $baseQuery()
            ->where($cat['is_sub'] ? 'sub_category_id' : 'category_id', $cat['id'])
            ->inRandomOrder()
            ->take(12)
            ->get();

        if ($items->isNotEmpty()) {
            $categorySections->push([
                'slug' => $cat['slug'],
                'title' => $cat['name'],
                'viewAllUrl' => route('marketplace.index', $cat['slug']),
                'items' => $items,
            ]);
        }
    }

    return Inertia::render('Home', [
        'featuredListings' => $featuredListings,
        'categorySections' => $categorySections->values(),
    ]);
})->name('home');

// Marketplace & Search Routes
Route::get('/marketplace/location-options', [MarketplaceController::class, 'locationOptions'])->name('marketplace.location-options');
Route::get('/marketplace/{slug}/{typeSlug}', [MarketplaceController::class, 'index'])
    ->whereIn('typeSlug', ['auctions', 'normal-products'])
    ->name('marketplace.type');
Route::get('/marketplace/{slug?}', [MarketplaceController::class, 'index'])->name('marketplace.index');
Route::get('/search-marketplace', [MarketplaceController::class, 'index'])->name('marketplace.search');

// Central XpertBid SSO & In-App Auth Routes
Route::get('/sso/login', [SsoClientController::class, 'redirect'])->name('sso.login');
Route::get('/sso/silent-check', [SsoClientController::class, 'silentCheck'])->name('sso.silent');
Route::get('/sso/silent-challenge', [SsoClientController::class, 'silentChallenge'])->name('sso.silent-challenge');
Route::post('/sso/silent-exchange', [SsoClientController::class, 'silentExchange'])->name('sso.silent-exchange');
Route::get('/sso/callback', [SsoClientController::class, 'callback'])->name('sso.callback');
Route::get('/auth/google', [SsoClientController::class, 'googleRedirect'])->name('auth.google');

Route::middleware('guest')->group(function () {
    Route::post('/auth/login', [SsoClientController::class, 'login'])->name('auth.login');
    Route::post('/auth/register', [SsoClientController::class, 'register'])->name('auth.register');
    Route::post('/auth/forgot-password', [SsoClientController::class, 'forgotPassword'])->name('auth.forgot-password');
});

Route::post('/auth/verify-email', [SsoClientController::class, 'verifyEmail'])->name('auth.verify-email');
Route::post('/auth/resend-email-code', [SsoClientController::class, 'resendEmailCode'])->name('auth.resend-email-code');
Route::post('/auth/verify-phone', [SsoClientController::class, 'verifyPhone'])->name('auth.verify-phone');
Route::post('/auth/resend-phone-otp', [SsoClientController::class, 'resendPhoneOtp'])->name('auth.resend-phone-otp');

Route::post('/logout', [SsoClientController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

// XpertBuilds Admin Panel Routes
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');

    Route::get('/users', [AdminUserController::class, 'index'])->name('users.index');
    Route::post('/users', [AdminUserController::class, 'store'])->name('users.store');
    Route::get('/users/{user}', [AdminUserController::class, 'show'])->name('users.show');
    Route::put('/users/{user}', [AdminUserController::class, 'update'])->name('users.update');
    Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->name('users.destroy');

    Route::get('/roles', [AdminRoleController::class, 'index'])->name('roles.index');
    Route::post('/roles', [AdminRoleController::class, 'store'])->name('roles.store');
    Route::put('/roles/{role}', [AdminRoleController::class, 'update'])->name('roles.update');
    Route::delete('/roles/{role}', [AdminRoleController::class, 'destroy'])->name('roles.destroy');

    Route::resource('categories', AdminCategoryController::class)->except(['show'])->names('categories');
    Route::resource('dynamic-fields', AdminDynamicFieldController::class)->except(['show'])->names('dynamic-fields');

    Route::get('/listings', [AdminListingController::class, 'index'])->name('listings.index');
    Route::get('/listing-approvals', [AdminListingController::class, 'approvals'])->name('listings.approvals');
    Route::get('/listings/create', [AdminListingController::class, 'create'])->name('listings.create');
    Route::post('/listings', [AdminListingController::class, 'store'])->name('listings.store');
    Route::get('/listings/{listing}', [AdminListingController::class, 'show'])->name('listings.show');
    Route::get('/listings/{listing}/edit', [AdminListingController::class, 'edit'])->name('listings.edit');
    Route::match(['post', 'put'], '/listings/{listing}', [AdminListingController::class, 'update'])->name('listings.update');
    Route::post('/listings/{listing}/approve', [AdminListingController::class, 'approve'])->name('listings.approve');
    Route::post('/listings/{listing}/reject', [AdminListingController::class, 'reject'])->name('listings.reject');
    Route::post('/listings/{listing}/approve-changes', [AdminListingController::class, 'approveChanges'])->name('listings.approve-changes');
    Route::post('/listings/{listing}/reject-changes', [AdminListingController::class, 'rejectChanges'])->name('listings.reject-changes');
    Route::post('/listings/{listing}/toggle-featured', [AdminListingController::class, 'toggleFeatured'])->name('listings.toggle-featured');
    Route::delete('/listings/{listing}', [AdminListingController::class, 'destroy'])->name('listings.destroy');

    Route::get('/bids', [AdminBidController::class, 'index'])->name('bids.index');
    Route::post('/bids', [AdminBidController::class, 'store'])->name('bids.store');
    Route::put('/bids/{bid}', [AdminBidController::class, 'update'])->name('bids.update');
    Route::delete('/bids/{bid}', [AdminBidController::class, 'destroy'])->name('bids.destroy');

    Route::get('/chat', [AdminChatController::class, 'index'])->name('chat.index');
    Route::get('/chat/export', [AdminChatController::class, 'export'])->name('chat.export');

    Route::get('/buyer-requests', [AdminBuyerRequestController::class, 'index'])->name('buyer-requests.index');
    Route::get('/buyer-requests/{id}', [AdminBuyerRequestController::class, 'show'])->whereNumber('id')->name('buyer-requests.show');
    Route::post('/buyer-requests/{id}/close', [AdminBuyerRequestController::class, 'close'])->whereNumber('id')->name('buyer-requests.close');
    Route::delete('/buyer-requests/{id}', [AdminBuyerRequestController::class, 'destroy'])->whereNumber('id')->name('buyer-requests.destroy');
    Route::get('/buyer-request-offers', [AdminBuyerRequestOfferController::class, 'index'])->name('buyer-request-offers.index');
    Route::get('/buyer-request-alerts', [AdminBuyerRequestAlertLogController::class, 'index'])->name('buyer-request-alerts.index');
    Route::get('/buyer-request-alerts/export', [AdminBuyerRequestAlertLogController::class, 'export'])->name('buyer-request-alerts.export');
    Route::get('/buyer-request-alerts/{log}', [AdminBuyerRequestAlertLogController::class, 'show'])->name('buyer-request-alerts.show');
    Route::post('/buyer-request-alerts/{log}/resend', [AdminBuyerRequestAlertLogController::class, 'resend'])->name('buyer-request-alerts.resend');

    Route::resource('blogs', AdminBlogController::class)->except(['show'])->names('blogs');

    Route::get('/orders', [AdminOrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/export', [AdminOrderController::class, 'export'])->name('orders.export');
    Route::get('/orders/{id}', [AdminOrderController::class, 'show'])->whereNumber('id')->name('orders.show');
    Route::patch('/orders/{id}/status', [AdminOrderController::class, 'updateStatus'])->whereNumber('id')->name('orders.update-status');
});

Route::get('/product/{slug}', [ProductController::class, 'show'])->name('product.show');
Route::get('/search-listings', [ProductController::class, 'search'])->name('listings.search');
Route::get('/get-subcategories/{parentId}', [AdminCategoryController::class, 'getSubcategories']);
Route::get('/get-children/{id}', [AdminCategoryController::class, 'getChildren']);
Route::get('/get-dynamic-fields/{categoryId}/{listingType}', [ListingController::class, 'getDynamicFields']);

// Authenticated Seller Routes (No KYC required)
Route::middleware('auth')->group(function () {
    Route::get('/sell', [ListingController::class, 'create'])->name('sell.create');
    Route::post('/listings', [ListingController::class, 'store'])->name('listings.store');
    Route::get('/my-listings', [ListingController::class, 'index'])->name('my-listings');
    Route::get('/my-bids', [BidController::class, 'index'])->name('bids.index');
    Route::post('/bids', [BidController::class, 'placeBid'])->name('bids.store');
    Route::get('/favorites', [FavoritesController::class, 'index'])->name('favorites.index');
    Route::post('/favorites/toggle', [FavoritesController::class, 'toggle'])->name('favorites.toggle');

    // Authenticated Cart & User Orders
    Route::post('/cart/add', [CartController::class, 'add'])->name('cart.add');
    Route::put('/cart/{id}', [CartController::class, 'update'])->name('cart.update');
    Route::delete('/cart/{id}', [CartController::class, 'remove'])->name('cart.remove');
    Route::get('/my-orders', [CheckoutController::class, 'myOrders'])->name('orders.index');

    // Account Settings (My Profile & Address)
    Route::get('/account-settings', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::post('/account-settings/profile', [ProfileController::class, 'updateProfile'])->name('profile.update.details');
    Route::post('/account-settings/address', [ProfileController::class, 'updateAddress'])->name('profile.address.update');
    Route::delete('/account-settings', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Reverse Marketplace (Buyer Requests & Offers)
    Route::get('/buyer-requests', [BuyerRequestController::class, 'index'])->name('buyer-requests.index');
    Route::get('/buyer-requests/create', [BuyerRequestController::class, 'create'])->name('buyer-requests.create');
    Route::post('/buyer-requests', [BuyerRequestController::class, 'store'])->name('buyer-requests.store');
    Route::get('/buyer-requests/{buyerRequest}/edit', [BuyerRequestController::class, 'edit'])->name('buyer-requests.edit');
    Route::match(['post', 'put'], '/buyer-requests/{buyerRequest}', [BuyerRequestController::class, 'update'])->name('buyer-requests.update');
    Route::post('/buyer-requests/{buyerRequest}/close', [BuyerRequestController::class, 'close'])->name('buyer-requests.close');
    Route::post('/buyer-requests/{buyerRequest}/offers', [BuyerRequestController::class, 'storeOffer'])->name('buyer-requests.offers.store');
    Route::post('/buyer-requests/{buyerRequest}/offers/{offer}/accept', [BuyerRequestController::class, 'acceptOffer'])->name('buyer-requests.offers.accept');
    Route::post('/buyer-requests/{buyerRequest}/offers/{offer}/reject', [BuyerRequestController::class, 'rejectOffer'])->name('buyer-requests.offers.reject');
    Route::put('/buyer-request-offers/{offer}', [BuyerRequestController::class, 'updateOffer'])->name('buyer-request-offers.update');
    Route::delete('/buyer-request-offers/{offer}', [BuyerRequestController::class, 'destroyOffer'])->name('buyer-request-offers.destroy');
    Route::get('/seller/buyer-request-preferences', [SellerBuyerRequestController::class, 'preferences'])->name('seller.buyer-request-preferences.edit');
    Route::put('/seller/buyer-request-preferences', [SellerBuyerRequestController::class, 'savePreferences'])->name('seller.buyer-request-preferences.update');

    // Chat Routes
    Route::prefix('chat')->name('chat.')->group(function () {
        Route::get('/', [ChatController::class, 'index'])->name('index');
        Route::get('/open/{conversation}', [ChatController::class, 'open'])->name('open');
        Route::get('/unread-count', [ApiChatController::class, 'unreadPeopleCount'])->name('unread.count');
        Route::get('/conversations', [ApiChatController::class, 'index'])->name('conversations.index');
        Route::get('/conversations/{id}', [ApiChatController::class, 'show'])->name('conversations.show');
        Route::post('/initiate', [ApiChatController::class, 'initiate'])->name('initiate');
        Route::post('/messages', [ApiChatController::class, 'store'])->name('messages.store');
        Route::delete('/conversations/{id}', [ApiChatController::class, 'deleteConversation'])->name('conversations.destroy');
        Route::post('/conversations/{id}/important', [ApiChatController::class, 'toggleImportant'])->name('conversations.important');
    });
    Route::get('/listings/{listing}/edit', [ListingController::class, 'edit'])->name('listings.edit');
    Route::match(['post', 'put'], '/listings/{listing}', [ListingController::class, 'update'])->name('listings.update');
    Route::post('/listings/{listing}/cancel', [ListingController::class, 'cancel'])->name('listings.cancel');

    Route::get('/listing-drafts/{draft}/edit', [ListingController::class, 'editDraft'])->name('listing-drafts.edit');
    Route::match(['post', 'put'], '/listing-drafts/{draft}', [ListingController::class, 'updateDraft'])->name('listing-drafts.update');
    Route::post('/listing-drafts/{draft}/cancel', [ListingController::class, 'cancelDraft'])->name('listing-drafts.cancel');
});

// Public Reverse Marketplace browse & detail routes
Route::get('/seller/buyer-requests', [SellerBuyerRequestController::class, 'browse'])->name('seller.buyer-requests.browse');
Route::get('/buyer-requests/{buyerRequest}', [BuyerRequestController::class, 'show'])->name('buyer-requests.show');

// Public Blog Routes
Route::get('/blogs', [BlogController::class, 'index'])->name('blogs.index');
Route::get('/blogs/{slug}', [BlogController::class, 'show'])->name('blogs.show');

// Public / Guest Cart, Checkout & Order Tracking Routes
Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
Route::post('/checkout/process', [CheckoutController::class, 'processCheckout'])->name('checkout.process');
Route::get('/track-order', [CheckoutController::class, 'trackForm'])->name('orders.track');
Route::post('/track-order', [CheckoutController::class, 'trackLookup'])->name('orders.track.lookup');
Route::get('/order/{orderNumber}', [CheckoutController::class, 'show'])->name('orders.show');
