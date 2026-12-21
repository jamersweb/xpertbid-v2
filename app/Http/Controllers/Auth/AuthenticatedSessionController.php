<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;
use App\Support\EmailVerificationCodeSender;
use App\Support\EmailLogRecorder;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(Request $request): RedirectResponse
    {
        return redirect()->route('home', ['auth' => 'login']);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse|SymfonyResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        // Get the authenticated user
        $user = Auth::user();

        // If email is not verified, send fresh verification code right after login.
        if (!$user->hasVerifiedEmail()) {
            try {
                EmailVerificationCodeSender::send($user);
            } catch (\Throwable $e) {
                EmailLogRecorder::failed(
                    $user->email,
                    'Your Verification Code',
                    'VerificationCodeMail',
                    $e
                );

                Log::warning('Email verification code failed on login', [
                    'user_id' => $user->id,
                    'error' => $e->getMessage(),
                ]);
            }

            return redirect()->route('verification.notice');
        }

        // Check for admin role first
        if ($user->role === 'admin') {
            return $this->redirectToLoginTarget($request, 'admin.dashboard');
        }

        $matchedRole = Role::query()
            ->whereRaw('LOWER(name) = ?', [strtolower((string) $user->role)])
            ->with('permissions:id,name')
            ->first();

        $rolePermissions = $matchedRole
            ? $matchedRole->permissions->pluck('name')->all()
            : [];

        if (
            strtolower((string) $user->role) === 'seo'
            && Route::has('admin.seo.index')
            && ($user->can('seo-list') || in_array('seo-list', $rolePermissions, true))
        ) {
            return $this->redirectToLoginTarget($request, 'admin.seo.index');
        }

        $roleName = strtolower((string) $user->role);
        if (
            (str_contains($roleName, 'mall') || $roleName === 'mall')
            && Route::has('admin.malls.index')
            && ($user->can('mall-list') || in_array('mall-list', $rolePermissions, true))
        ) {
            return $this->redirectToLoginTarget($request, 'admin.malls.index');
        }

        if (
            (str_contains($roleName, 'mall') || $roleName === 'mall')
            && Route::has('admin.mall-sellers.index')
            && ($user->can('mall-seller-list') || in_array('mall-seller-list', $rolePermissions, true))
            && ! ($user->can('mall-list') || in_array('mall-list', $rolePermissions, true))
        ) {
            return $this->redirectToLoginTarget($request, 'admin.mall-sellers.index');
        }

        // Define permission-to-route mapping in order of priority
        $permissionRoutes = [
            'dashboard-list' => 'admin.dashboard',
            'mall-list' => 'admin.malls.index',
            'mall-seller-list' => 'admin.mall-sellers.index',
            'user-list' => 'admin.users.index',
            'role-list' => 'admin.roles.index',
            'auction-list' => 'admin.listings.index',
            'category-list' => 'admin.categories.index',
            'blog-list' => 'admin.blogs.index',
            'seo-list' => 'admin.seo.index',
            'slider-list' => 'admin.sliders.index',
            'order-list' => 'admin.orders.index',
        ];

        // Find the first route the user has permission to access
        foreach ($permissionRoutes as $permission => $route) {
            if (($user->can($permission) || in_array($permission, $rolePermissions, true)) && Route::has($route)) {
                return $this->redirectToLoginTarget($request, $route);
            }
        }

        // Fallback: if no permissions match, redirect to dashboard (will show 403 if no access)
        if ($request->session()->has('sso_authorize')) {
            $ssoParams = $request->session()->pull('sso_authorize');
            return redirect()->route('sso.authorize', $ssoParams);
        }

        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Force a full document visit when Inertia login transitions from public (@routes('public'))
     * into the admin panel (@routes('admin')), preventing missing Ziggy admin routes.
     */
    protected function redirectToLoginTarget(Request $request, string $routeName): RedirectResponse|SymfonyResponse
    {
        if ($request->inertia() && str_starts_with($routeName, 'admin.')) {
            return Inertia::location(route($routeName));
        }

        return redirect()->route($routeName);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $user = Auth::user();
        if ($user) {
            $user->tokens()->delete();
            app(\App\Services\SsoWebhookService::class)->dispatchUserLoggedOut($user->id);
        }

        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}
