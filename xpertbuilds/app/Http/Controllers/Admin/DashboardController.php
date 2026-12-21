<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Bid;
use App\Models\Blog;
use App\Models\BuyerRequest;
use App\Models\BuyerRequestOffer;
use App\Models\Category;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\ListingDraft;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $months = collect(range(11, 0))->map(fn (int $offset) => Carbon::now()->subMonths($offset)->startOfMonth());
        $startDate = $months->first()->copy();
        $monthKeys = $months->map(fn (Carbon $m) => $m->format('Y-m'))->all();
        $monthLabels = $months->map(fn (Carbon $m) => $m->format('M Y'))->all();

        $monthlyCounts = function (string $modelClass, ?callable $scope = null) use ($startDate, $monthKeys): array {
            $query = $modelClass::query()
                ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as ym, COUNT(*) as total")
                ->where('created_at', '>=', $startDate);

            if ($scope) {
                $scope($query);
            }

            $rows = $query->groupBy('ym')->pluck('total', 'ym');

            return array_map(fn (string $ym) => (int) ($rows[$ym] ?? 0), $monthKeys);
        };

        $revenueRows = Order::query()
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as ym, COALESCE(SUM(total), 0) as total")
            ->where('created_at', '>=', $startDate)
            ->where('status', '!=', 'cancelled')
            ->groupBy('ym')
            ->pluck('total', 'ym');

        $monthlyRevenue = array_map(fn (string $ym) => (float) ($revenueRows[$ym] ?? 0), $monthKeys);

        $stats = [
            // Users & Access
            'total_users' => User::query()->count(),
            'verified_users' => User::query()->where('is_verified', true)->count(),
            'admin_users' => User::query()->whereIn('role', ['admin', 'superadmin'])->count(),
            'total_roles' => Role::query()->count(),

            // Marketplace & Listings
            'total_listings' => Listing::query()->count(),
            'active_listings' => Listing::query()->where('status', 'active')->count(),
            'pending_approvals' => Listing::query()
                ->where(function ($q) {
                    $q->whereIn('status', ['inactive', 'pending'])
                        ->orWhereNotNull('pending_changes');
                })
                ->count(),
            'auction_listings' => Listing::query()->where('list_type', 'auction')->count(),
            'normal_listings' => Listing::query()->where('list_type', 'normal')->count(),
            'featured_listings' => Listing::query()->where('is_featured', true)->count(),
            'draft_listings' => ListingDraft::query()->count(),

            // Bids, Orders & Revenue
            'total_bids' => Bid::query()->count(),
            'total_orders' => Order::query()->count(),
            'pending_orders' => Order::query()->where('status', 'pending')->count(),
            'completed_orders' => Order::query()->where('status', 'completed')->count(),
            'total_revenue' => (float) Order::query()->where('status', '!=', 'cancelled')->sum('total'),

            // Reverse Marketplace & Content
            'total_buyer_requests' => BuyerRequest::query()->count(),
            'open_buyer_requests' => BuyerRequest::query()->where('status', BuyerRequest::STATUS_OPEN)->count(),
            'total_request_offers' => BuyerRequestOffer::query()->count(),
            'total_blogs' => Blog::query()->count(),
            'total_categories' => Category::query()->count(),
            'total_conversations' => Conversation::query()->count(),

            // 12-Month Series
            'month_labels' => $monthLabels,
            'series' => [
                'users' => $monthlyCounts(User::class),
                'listings' => $monthlyCounts(Listing::class),
                'auctions' => $monthlyCounts(Listing::class, fn ($q) => $q->where('list_type', 'auction')),
                'normal' => $monthlyCounts(Listing::class, fn ($q) => $q->where('list_type', 'normal')),
                'bids' => $monthlyCounts(Bid::class),
                'orders' => $monthlyCounts(Order::class),
                'buyer_requests' => $monthlyCounts(BuyerRequest::class),
                'revenue' => $monthlyRevenue,
            ],
        ];

        $scheduledJobs = [
            [
                'key' => 'auction_status',
                'name' => 'Auction Status Check',
                'command' => 'php artisan auction:check-status',
                'schedule' => 'Every Minute',
                'description' => 'Closes expired auctions, awards highest bidders, and emails winners, losers, and sellers.',
                'last_run_at' => Cache::get('auction_status_last_checked_at'),
                'icon' => 'fa-gavel',
                'tone' => 'indigo',
            ],
            [
                'key' => 'featured_expire',
                'name' => 'Expire Featured Listings',
                'command' => 'php artisan listings:expire-featured',
                'schedule' => 'Hourly',
                'description' => 'Unfeatures active listings once their featured_until promotion period ends.',
                'last_run_at' => Cache::get('featured_expire_last_run_at'),
                'icon' => 'fa-star',
                'tone' => 'amber',
            ],
        ];

        $recentOrders = Order::query()
            ->latest('id')
            ->limit(6)
            ->get(['id', 'order_number', 'billing_name', 'total', 'payment_method', 'status', 'created_at']);

        $recentListings = Listing::query()
            ->with(['user:id,name', 'category:id,name'])
            ->latest('id')
            ->limit(6)
            ->get(['id', 'user_id', 'category_id', 'title', 'slug', 'list_type', 'status', 'is_featured', 'created_at']);

        $recentUsers = User::query()
            ->latest('id')
            ->limit(6)
            ->get(['id', 'xpertbid_user_id', 'name', 'email', 'phone', 'role', 'is_verified', 'created_at']);

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'scheduledJobs' => $scheduledJobs,
            'recentOrders' => $recentOrders,
            'recentListings' => $recentListings,
            'recentUsers' => $recentUsers,
        ]);
    }
}
