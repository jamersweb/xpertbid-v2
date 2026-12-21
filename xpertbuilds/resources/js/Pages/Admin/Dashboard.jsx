import React from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Link } from '@inertiajs/react';

function buildSparkline(values = [], labels = []) {
    if (!values.length) {
        return {
            linePath: 'M0,58 L260,58',
            areaPath: 'M0,58 L260,58 L260,64 L0,64 Z',
            points: [],
        };
    }

    const max = Math.max(...values, 1);
    const stepX = values.length > 1 ? 260 / (values.length - 1) : 260;
    const points = values.map((value, index) => {
        const x = Number((index * stepX).toFixed(1));
        const y = Number((58 - (value / max) * 44).toFixed(1));
        return {
            x,
            y,
            value,
            label: labels[index] || `Month ${index + 1}`,
        };
    });

    const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    return {
        linePath,
        areaPath: `${linePath} L260,64 L0,64 Z`,
        points,
    };
}

const ORDER_STATUS_BADGE = {
    pending: 'bg-amber-50 text-amber-700',
    processing: 'bg-blue-50 text-blue-700',
    completed: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-rose-50 text-rose-700',
};

const LISTING_STATUS_BADGE = {
    active: 'bg-emerald-50 text-emerald-700',
    inactive: 'bg-amber-50 text-amber-700',
    pending: 'bg-amber-50 text-amber-700',
    awarded: 'bg-indigo-50 text-indigo-700',
    rejected: 'bg-rose-50 text-rose-700',
};

export default function Dashboard({
    stats = {},
    scheduledJobs = [],
    recentOrders = [],
    recentListings = [],
    recentUsers = [],
}) {
    const labels = stats.month_labels || [];
    const series = stats.series || {};

    const primaryCards = [
        {
            key: 'total_users',
            label: 'Total Users',
            value: stats.total_users,
            sub: `${Number(stats.verified_users || 0).toLocaleString()} verified · ${Number(stats.admin_users || 0)} staff`,
            line: '#5B5BF7',
            fill: 'rgba(91, 91, 247, 0.12)',
            series: series.users || [],
            icon: 'fa-users',
            href: route('admin.users.index'),
        },
        {
            key: 'total_listings',
            label: 'Total Listings',
            value: stats.total_listings,
            sub: `${Number(stats.active_listings || 0)} active · ${Number(stats.pending_approvals || 0)} pending approval`,
            line: '#0EA5E9',
            fill: 'rgba(14, 165, 233, 0.12)',
            series: series.listings || [],
            icon: 'fa-boxes-stacked',
            href: route('admin.listings.index'),
        },
        {
            key: 'auction_listings',
            label: 'Auction Listings',
            value: stats.auction_listings,
            sub: `${Number(stats.total_bids || 0).toLocaleString()} total bids placed`,
            line: '#8B5CF6',
            fill: 'rgba(139, 92, 246, 0.12)',
            series: series.auctions || [],
            icon: 'fa-gavel',
            href: route('admin.bids.index'),
        },
        {
            key: 'normal_listings',
            label: 'Normal Listings',
            value: stats.normal_listings,
            sub: `${Number(stats.featured_listings || 0)} featured · ${Number(stats.draft_listings || 0)} drafts`,
            line: '#10B981',
            fill: 'rgba(16, 185, 129, 0.12)',
            series: series.normal || [],
            icon: 'fa-tag',
            href: route('admin.listings.index'),
        },
        {
            key: 'total_orders',
            label: 'Total Orders',
            value: stats.total_orders,
            sub: `${Number(stats.pending_orders || 0)} pending · ${Number(stats.completed_orders || 0)} completed`,
            line: '#F59E0B',
            fill: 'rgba(245, 158, 11, 0.14)',
            series: series.orders || [],
            icon: 'fa-cart-shopping',
            href: route('admin.orders.index'),
        },
        {
            key: 'total_revenue',
            label: 'Order Revenue (PKR)',
            value: stats.total_revenue,
            sub: 'Excluding cancelled orders',
            line: '#059669',
            fill: 'rgba(5, 150, 105, 0.12)',
            series: series.revenue || [],
            icon: 'fa-sack-dollar',
            href: route('admin.orders.index'),
            isCurrency: true,
        },
        {
            key: 'total_bids',
            label: 'Total Bids',
            value: stats.total_bids,
            sub: 'Across all auction listings',
            line: '#EC4899',
            fill: 'rgba(236, 72, 153, 0.12)',
            series: series.bids || [],
            icon: 'fa-hand-holding-dollar',
            href: route('admin.bids.index'),
        },
        {
            key: 'buyer_requests',
            label: 'Buyer Requests',
            value: stats.total_buyer_requests,
            sub: `${Number(stats.open_buyer_requests || 0)} open · ${Number(stats.total_request_offers || 0)} offers`,
            line: '#3B82F6',
            fill: 'rgba(59, 130, 246, 0.12)',
            series: series.buyer_requests || [],
            icon: 'fa-clipboard-list',
            href: route('admin.buyer-requests.index'),
        },
    ];

    const listingsSeries = series.listings || [];
    const ordersSeries = series.orders || [];
    const requestsSeries = series.buyer_requests || [];
    const barMax = Math.max(...listingsSeries, ...ordersSeries, ...requestsSeries, 1);

    return (
        <AdminLayout title="Dashboard">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Live overview across users, listings, auctions, orders, buyer requests, and scheduled jobs.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={route('admin.listings.approvals')}
                            className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-gray-800 shadow-xs"
                        >
                            <i className="fa-solid fa-check-double text-xs" />
                            Approvals ({Number(stats.pending_approvals || 0)})
                        </Link>
                        <Link
                            href={route('admin.orders.index')}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-xs"
                        >
                            <i className="fa-solid fa-cart-shopping text-xs" />
                            Orders
                        </Link>
                        <Link
                            href={route('admin.users.index')}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-xs"
                        >
                            <i className="fa-solid fa-users text-xs" />
                            Users
                        </Link>
                    </div>
                </div>

                {/* 8 Sparkline KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                    {primaryCards.map((card) => {
                        const { linePath, areaPath, points } = buildSparkline(card.series, labels);
                        return (
                            <Link
                                key={card.key}
                                href={card.href}
                                className="rounded-2xl bg-white border border-gray-100 p-5 shadow-xs hover:shadow-md transition-shadow block"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                        {card.label}
                                    </span>
                                    <span className="h-8 w-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-600">
                                        <i className={`fa-solid ${card.icon} text-sm`} />
                                    </span>
                                </div>
                                <div className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                                    {Number(card.value || 0).toLocaleString()}
                                    {card.isCurrency ? <span className="text-sm font-bold text-gray-500 ml-1">PKR</span> : null}
                                </div>
                                <p className="text-[11px] text-gray-500 mt-1 mb-3 truncate">{card.sub}</p>
                                <svg viewBox="0 0 260 64" className="w-full h-14 overflow-visible" preserveAspectRatio="none">
                                    <path d={areaPath} fill={card.fill} />
                                    <path d={linePath} fill="none" stroke={card.line} strokeWidth="2.5" strokeLinecap="round" />
                                    {points.map((pt, idx) => (
                                        <circle
                                            key={idx}
                                            cx={pt.x}
                                            cy={pt.y}
                                            r="3"
                                            fill={card.line}
                                            className="opacity-0 hover:opacity-100 transition-opacity"
                                        >
                                            <title>{`${pt.label}: ${Number(pt.value).toLocaleString()}`}</title>
                                        </circle>
                                    ))}
                                </svg>
                            </Link>
                        );
                    })}
                </div>

                {/* Secondary Platform Counts Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <Link href={route('admin.categories.index')} className="rounded-2xl bg-white border border-gray-100 p-4 shadow-xs hover:shadow-sm">
                        <div className="text-xs font-semibold text-gray-400 uppercase">Categories</div>
                        <div className="text-xl font-extrabold text-gray-900 mt-1">{Number(stats.total_categories || 0).toLocaleString()}</div>
                    </Link>
                    <Link href={route('admin.blogs.index')} className="rounded-2xl bg-white border border-gray-100 p-4 shadow-xs hover:shadow-sm">
                        <div className="text-xs font-semibold text-gray-400 uppercase">Blog Posts</div>
                        <div className="text-xl font-extrabold text-gray-900 mt-1">{Number(stats.total_blogs || 0).toLocaleString()}</div>
                    </Link>
                    <Link href={route('admin.chat.index')} className="rounded-2xl bg-white border border-gray-100 p-4 shadow-xs hover:shadow-sm">
                        <div className="text-xs font-semibold text-gray-400 uppercase">Conversations</div>
                        <div className="text-xl font-extrabold text-gray-900 mt-1">{Number(stats.total_conversations || 0).toLocaleString()}</div>
                    </Link>
                    <Link href={route('admin.roles.index')} className="rounded-2xl bg-white border border-gray-100 p-4 shadow-xs hover:shadow-sm">
                        <div className="text-xs font-semibold text-gray-400 uppercase">Roles</div>
                        <div className="text-xl font-extrabold text-gray-900 mt-1">{Number(stats.total_roles || 0).toLocaleString()}</div>
                    </Link>
                </div>

                {/* 12-Month Marketplace Activity Chart + Scheduled Jobs */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* 12-Month Grouped Bar Chart */}
                    <div className="xl:col-span-7 rounded-2xl bg-white border border-gray-100 p-6 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div>
                                <h2 className="text-base font-bold text-gray-900">12-Month Marketplace Activity</h2>
                                <p className="text-xs text-gray-500">Monthly listings, orders, and buyer requests</p>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-semibold text-gray-600">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-xs bg-[#0EA5E9]" />
                                    Listings
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]" />
                                    Orders
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-xs bg-[#3B82F6]" />
                                    Requests
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-44 pt-4 border-b border-gray-100 pb-2">
                            {labels.map((lbl, idx) => {
                                const lVal = listingsSeries[idx] || 0;
                                const oVal = ordersSeries[idx] || 0;
                                const rVal = requestsSeries[idx] || 0;
                                const h = (v) => Math.max(4, Math.round((v / barMax) * 140));
                                return (
                                    <div key={lbl} className="flex flex-col items-center gap-1 h-full justify-end group">
                                        <div className="flex items-end gap-0.5 w-full justify-center">
                                            <div
                                                className="w-1.5 sm:w-2 rounded-t bg-[#0EA5E9]"
                                                style={{ height: `${h(lVal)}px` }}
                                                title={`${lbl} Listings: ${lVal}`}
                                            />
                                            <div
                                                className="w-1.5 sm:w-2 rounded-t bg-[#F59E0B]"
                                                style={{ height: `${h(oVal)}px` }}
                                                title={`${lbl} Orders: ${oVal}`}
                                            />
                                            <div
                                                className="w-1.5 sm:w-2 rounded-t bg-[#3B82F6]"
                                                style={{ height: `${h(rVal)}px` }}
                                                title={`${lbl} Buyer Requests: ${rVal}`}
                                            />
                                        </div>
                                        <span className="text-[9px] text-gray-400 truncate max-w-full">
                                            {lbl.split(' ')[0]}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Scheduled Jobs & Cron Monitoring */}
                    <div className="xl:col-span-5 rounded-2xl bg-white border border-gray-100 p-6 shadow-xs space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-base font-bold text-gray-900">Scheduled Jobs</h2>
                                <p className="text-xs text-gray-500">Background tasks &amp; last execution timestamps</p>
                            </div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {scheduledJobs.length} Active
                            </span>
                        </div>

                        <div className="space-y-3">
                            {scheduledJobs.map((job) => (
                                <div
                                    key={job.key}
                                    className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-2"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="h-8 w-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 shrink-0">
                                                <i className={`fa-solid ${job.icon} text-xs`} />
                                            </span>
                                            <div>
                                                <div className="text-sm font-bold text-gray-900">{job.name}</div>
                                                <code className="text-[11px] text-gray-500">{job.command}</code>
                                            </div>
                                        </div>
                                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 shrink-0">
                                            {job.schedule}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 leading-relaxed">{job.description}</p>
                                    <div className="flex items-center justify-between pt-1 border-t border-gray-200/70 text-xs">
                                        <span className="text-gray-500 font-medium">Last Run:</span>
                                        <span className={`font-semibold ${job.last_run_at ? 'text-emerald-700' : 'text-amber-600'}`}>
                                            {job.last_run_at ? new Date(job.last_run_at).toLocaleString() : 'Not run yet'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Recent Orders & Recent Listings */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Orders */}
                    <div className="rounded-2xl bg-white border border-gray-100 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-gray-900">Recent Orders</h2>
                            <Link href={route('admin.orders.index')} className="text-xs font-semibold text-gray-600 hover:text-black">
                                View all &rarr;
                            </Link>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Order</th>
                                        <th className="px-5 py-3 font-semibold">Customer</th>
                                        <th className="px-5 py-3 font-semibold">Total</th>
                                        <th className="px-5 py-3 font-semibold">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {recentOrders.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-5 py-8 text-center text-gray-400">
                                                No orders yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentOrders.map((o) => (
                                            <tr key={o.id} className="hover:bg-gray-50/60">
                                                <td className="px-5 py-3 font-bold text-gray-900">
                                                    <Link href={route('admin.orders.show', o.id)} className="hover:underline">
                                                        {o.order_number}
                                                    </Link>
                                                </td>
                                                <td className="px-5 py-3 text-gray-700 truncate max-w-[140px]">
                                                    {o.billing_name}
                                                </td>
                                                <td className="px-5 py-3 font-semibold text-gray-900">
                                                    {Number(o.total || 0).toLocaleString()} PKR
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span
                                                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                                                            ORDER_STATUS_BADGE[o.status] || 'bg-gray-100 text-gray-700'
                                                        }`}
                                                    >
                                                        {o.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Listings */}
                    <div className="rounded-2xl bg-white border border-gray-100 shadow-xs overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-gray-900">Recent Listings</h2>
                            <Link href={route('admin.listings.index')} className="text-xs font-semibold text-gray-600 hover:text-black">
                                View all &rarr;
                            </Link>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Listing</th>
                                        <th className="px-5 py-3 font-semibold">Type</th>
                                        <th className="px-5 py-3 font-semibold">Seller</th>
                                        <th className="px-5 py-3 font-semibold">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {recentListings.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-5 py-8 text-center text-gray-400">
                                                No listings yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentListings.map((l) => (
                                            <tr key={l.id} className="hover:bg-gray-50/60">
                                                <td className="px-5 py-3 font-semibold text-gray-900 max-w-[180px] truncate">
                                                    <Link href={route('admin.listings.show', l.slug || l.id)} className="hover:underline">
                                                        {l.title}
                                                    </Link>
                                                </td>
                                                <td className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                                                    {l.list_type}
                                                </td>
                                                <td className="px-5 py-3 text-gray-700 truncate max-w-[120px]">
                                                    {l.user?.name || '-'}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span
                                                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                                                            LISTING_STATUS_BADGE[l.status] || 'bg-gray-100 text-gray-700'
                                                        }`}
                                                    >
                                                        {l.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Recent Users Table */}
                <div className="rounded-2xl bg-white border border-gray-100 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <h2 className="text-base font-bold text-gray-900">Recent Users</h2>
                        <Link href={route('admin.users.index')} className="text-xs font-semibold text-gray-600 hover:text-black">
                            View all &rarr;
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-6 py-3 font-semibold">User</th>
                                    <th className="px-6 py-3 font-semibold">Contact</th>
                                    <th className="px-6 py-3 font-semibold">Role</th>
                                    <th className="px-6 py-3 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {recentUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-8 text-center text-gray-400">
                                            No users found yet.
                                        </td>
                                    </tr>
                                ) : (
                                    recentUsers.map((u) => (
                                        <tr key={u.id} className="hover:bg-gray-50/70">
                                            <td className="px-6 py-3.5 font-semibold text-gray-900">
                                                {u.name}
                                            </td>
                                            <td className="px-6 py-3.5 text-gray-600">
                                                {u.email || u.phone || '-'}
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 capitalize">
                                                    {u.role || 'user'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3.5">
                                                {u.is_verified ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                        <i className="fa-solid fa-circle-check text-[10px]" />
                                                        Verified
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                                        Unverified
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
