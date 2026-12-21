import React from 'react';
import { Link, usePage } from '@inertiajs/react';

const menuItems = [
    { name: 'Dashboard', icon: 'fa-gauge-high', route: 'admin.dashboard', permission: 'dashboard-list' },
    { type: 'divider', label: 'Management' },
    { name: 'Users', icon: 'fa-users', route: 'admin.users.index', permission: 'user-list' },
    { name: 'Listings', icon: 'fa-gavel', route: 'admin.listings.index', permission: 'listing-list' },
    { name: 'Listing Approvals', icon: 'fa-clipboard-check', route: 'admin.listings.approvals', permission: 'listing-list', badgeKey: 'pendingApprovalsCount' },
    { name: 'Bids', icon: 'fa-hand-holding-dollar', route: 'admin.bids.index', permission: 'bid-list' },
    { name: 'Orders', icon: 'fa-cart-shopping', route: 'admin.orders.index', permission: 'order-list' },
    { name: 'Buyer Requests', icon: 'fa-clipboard-list', route: 'admin.buyer-requests.index', permission: 'buyer-request-list' },
    { name: 'Request Offers', icon: 'fa-handshake', route: 'admin.buyer-request-offers.index', permission: 'buyer-request-list' },
    { name: 'Request Alerts', icon: 'fa-bell', route: 'admin.buyer-request-alerts.index', permission: 'buyer-request-list' },
    { name: 'Blogs', icon: 'fa-newspaper', route: 'admin.blogs.index', permission: 'blog-list' },
    { name: 'Chat', icon: 'fa-comments', route: 'admin.chat.index', permission: 'chat-list' },
    { name: 'Categories', icon: 'fa-layer-group', route: 'admin.categories.index', permission: 'category-list' },
    { name: 'Dynamic Fields', icon: 'fa-wand-magic-sparkles', route: 'admin.dynamic-fields.index', permission: 'dynamic-field-list' },
    { name: 'Roles & Permissions', icon: 'fa-user-shield', route: 'admin.roles.index', permission: 'role-list' },
];

export default function AdminSidebar({ isOpen }) {
    const { url, props } = usePage();
    const role = String(props?.auth?.user?.role || '').toLowerCase();
    const permissions = new Set(props?.auth?.permissions || []);
    const isFullAdmin = ['admin', 'superadmin'].includes(role);

    const canShowMenuItem = (item) => {
        if (item.type === 'divider') return true;
        if (isFullAdmin) return true;
        return item.permission ? permissions.has(item.permission) : false;
    };

    const visibleMenuItems = [];
    let pendingDivider = null;

    menuItems.forEach((item) => {
        if (item.type === 'divider') {
            pendingDivider = item;
            return;
        }
        if (!canShowMenuItem(item)) return;
        if (pendingDivider && visibleMenuItems.length > 0) {
            visibleMenuItems.push(pendingDivider);
        }
        visibleMenuItems.push(item);
        pendingDivider = null;
    });

    return (
        <aside
            className={`fixed left-0 top-0 h-screen bg-white border-r border-gray-200 z-40 transition-all duration-300 shadow-xl ${isOpen ? 'w-64' : 'w-20'}`}
        >
            <div className="h-16 flex items-center justify-center border-b border-gray-100 px-4">
                <Link href={route('admin.dashboard')} className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black text-white text-sm font-extrabold">
                        XB
                    </span>
                    {isOpen && (
                        <div className="leading-tight">
                            <div className="text-base font-extrabold tracking-tight text-gray-900">XpertBuilds</div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Admin Panel</div>
                        </div>
                    )}
                </Link>
            </div>

            <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100vh-64px)] custom-scrollbar">
                {visibleMenuItems.map((item, index) => {
                    if (item.type === 'divider') {
                        return isOpen ? (
                            <div key={index} className="px-3 pt-4 pb-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{item.label}</span>
                            </div>
                        ) : (
                            <div key={index} className="h-px bg-gray-100 my-4 mx-2" />
                        );
                    }

                    const targetPath = route(item.route, {}, false);
                    const isActive = item.route === 'admin.dashboard'
                        ? url === '/admin' || url === '/admin/'
                        : url.startsWith(targetPath);
                    const badgeCount = item.badgeKey ? Number(props?.auth?.[item.badgeKey] || 0) : 0;

                    return (
                        <Link
                            key={index}
                            href={route(item.route)}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative ${
                                isActive
                                    ? 'bg-black text-white shadow-lg shadow-black/20'
                                    : 'text-gray-500 hover:bg-gray-50 hover:text-black'
                            }`}
                        >
                            <div className={`flex items-center justify-center transition-all ${isOpen ? 'w-6' : 'w-full'}`}>
                                <i className={`fa-solid ${item.icon} ${isOpen ? 'text-sm' : 'text-lg'}`}></i>
                            </div>

                            {isOpen && (
                                <span className="text-sm font-semibold truncate flex-1">{item.name}</span>
                            )}

                            {isOpen && badgeCount > 0 && (
                                <span
                                    className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                                        isActive ? 'bg-amber-400 text-black' : 'bg-amber-100 text-amber-800'
                                    }`}
                                >
                                    {badgeCount}
                                </span>
                            )}

                            {!isOpen && (
                                <div className="absolute left-full ml-4 px-3 py-2 bg-black text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                                    {item.name}
                                </div>
                            )}
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}

