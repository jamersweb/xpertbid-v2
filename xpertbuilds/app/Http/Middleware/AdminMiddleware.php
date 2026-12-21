<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user) {
            return redirect()->route('home')->with('error', 'Please sign in to access the admin panel.');
        }

        $role = strtolower((string) ($user->role ?? ''));
        if (in_array($role, ['admin', 'superadmin'], true) || $user->hasAnyRole(['superadmin', 'admin'])) {
            return $next($request);
        }

        $routePermissions = [
            'admin.dashboard' => 'dashboard-list',
            'admin.users.index' => 'user-list',
            'admin.users.show' => 'user-list',
            'admin.users.store' => 'user-create',
            'admin.users.update' => 'user-edit',
            'admin.users.destroy' => 'user-delete',
            'admin.roles.index' => 'role-list',
            'admin.roles.store' => 'role-create',
            'admin.roles.update' => 'role-edit',
            'admin.roles.destroy' => 'role-delete',
            'admin.categories.index' => 'category-list',
            'admin.categories.create' => 'category-create',
            'admin.categories.store' => 'category-create',
            'admin.categories.edit' => 'category-edit',
            'admin.categories.update' => 'category-edit',
            'admin.categories.destroy' => 'category-delete',
            'admin.dynamic-fields.index' => 'dynamic-field-list',
            'admin.dynamic-fields.create' => 'dynamic-field-create',
            'admin.dynamic-fields.store' => 'dynamic-field-create',
            'admin.dynamic-fields.edit' => 'dynamic-field-edit',
            'admin.dynamic-fields.update' => 'dynamic-field-edit',
            'admin.dynamic-fields.destroy' => 'dynamic-field-delete',
            'admin.listings.index' => 'listing-list',
            'admin.listings.approvals' => 'listing-list',
            'admin.listings.show' => 'listing-list',
            'admin.listings.create' => 'listing-create',
            'admin.listings.store' => 'listing-create',
            'admin.listings.edit' => 'listing-edit',
            'admin.listings.update' => 'listing-edit',
            'admin.listings.approve' => 'listing-edit',
            'admin.listings.reject' => 'listing-edit',
            'admin.listings.approve-changes' => 'listing-edit',
            'admin.listings.reject-changes' => 'listing-edit',
            'admin.listings.toggle-featured' => 'listing-edit',
            'admin.listings.destroy' => 'listing-delete',
            'admin.bids.index' => 'bid-list',
            'admin.bids.store' => 'bid-create',
            'admin.bids.update' => 'bid-edit',
            'admin.bids.destroy' => 'bid-delete',
            'admin.chat.index' => 'chat-list',
            'admin.chat.export' => 'chat-export',
            'admin.buyer-requests.index' => 'buyer-request-list',
            'admin.buyer-requests.show' => 'buyer-request-list',
            'admin.buyer-requests.close' => 'buyer-request-list',
            'admin.buyer-requests.destroy' => 'buyer-request-list',
            'admin.buyer-request-offers.index' => 'buyer-request-list',
            'admin.buyer-request-alerts.index' => 'buyer-request-list',
            'admin.buyer-request-alerts.show' => 'buyer-request-list',
            'admin.buyer-request-alerts.resend' => 'buyer-request-list',
            'admin.buyer-request-alerts.export' => 'buyer-request-list',
            'admin.blogs.index' => 'blog-list',
            'admin.blogs.create' => 'blog-list',
            'admin.blogs.store' => 'blog-list',
            'admin.blogs.edit' => 'blog-list',
            'admin.blogs.update' => 'blog-list',
            'admin.blogs.destroy' => 'blog-list',
            'admin.orders.index' => 'order-list',
            'admin.orders.show' => 'order-list',
            'admin.orders.update-status' => 'order-list',
            'admin.orders.export' => 'order-list',
        ];

        $routeName = (string) ($request->route()?->getName() ?? '');
        $requiredPermission = $routePermissions[$routeName] ?? null;

        if ($requiredPermission && $user->can($requiredPermission)) {
            return $next($request);
        }

        abort(403, 'Unauthorized access to XpertBuilds Admin Panel.');
    }
}

