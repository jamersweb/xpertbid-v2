<?php

namespace App\Http\Middleware;

use App\Http\Controllers\CartController;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Conversation;
use App\Models\Currency;
use App\Models\Favorite;
use App\Models\Listing;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $role = strtolower((string) ($user?->role ?? ''));
        $permissions = $user ? $user->getAllPermissions()->pluck('name')->values()->all() : [];
        $canAccessAdmin = $user && (
            in_array($role, ['admin', 'superadmin'], true)
            || $user->hasAnyRole(['superadmin', 'admin'])
            || count($permissions) > 0
        );

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'xpertbid_user_id' => $user->xpertbid_user_id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'profile_pic' => $user->profile_pic,
                    'role' => $user->role,
                    'is_corporate_verified' => $user->is_corporate_verified,
                    'is_verified' => $user->is_verified,
                    'verification_type' => $user->verification_type,
                ] : null,
                'permissions' => $permissions,
                'canAccessAdmin' => (bool) $canAccessAdmin,
                'pendingApprovalsCount' => $canAccessAdmin
                    ? Listing::query()->where(function ($q) {
                        $q->whereIn('status', ['inactive', 'pending'])
                            ->orWhereNotNull('pending_changes');
                    })->count()
                    : 0,
                'chatUnreadPeople' => $user
                    ? Conversation::query()
                        ->where(function ($q) use ($user) {
                            $q->where(fn ($sub) => $sub->where('user_one_id', $user->id)->where('user_one_deleted', false))
                                ->orWhere(fn ($sub) => $sub->where('user_two_id', $user->id)->where('user_two_deleted', false));
                        })
                        ->whereHas('messages', fn ($q) => $q->where('sender_id', '!=', $user->id)->where('is_read', false))
                        ->count()
                    : 0,
            ],
            'sso' => [
                'xpertbidUrl' => config('sso.xpertbid_url'),
                'silentChecked' => (time() - (int) $request->session()->get('sso_silent_checked_at', 0)) < 10,
                'isOnLocal' => (bool) config('app.is_on_local'),
            ],
            'navCategories' => fn () => Category::query()
                ->with(['subCategories' => fn ($q) => $q->orderBy('name')])
                ->whereNull('parent_id')
                ->whereNull('sub_category_id')
                ->orderBy('id')
                ->get(['id', 'name', 'slug', 'image', 'icon']),
            'currencies' => fn () => Currency::query()
                ->where('is_active', true)
                ->orderBy('id')
                ->get(['code', 'symbol', 'rate_to_pkr']),
            'favoriteListingIds' => fn () => $user
                ? Favorite::query()
                    ->where('user_id', $user->id)
                    ->pluck('listing_id')
                    ->map(fn ($id) => (int) $id)
                    ->values()
                    ->all()
                : [],
            'cart' => fn () => $user
                ? CartController::formatCartItems(
                    Cart::where('user_id', $user->id)->with('listing')->latest('id')->get()
                )
                : [],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'info' => fn () => $request->session()->get('info'),
            ],
        ];
    }
}
