import React, { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { useAuthModal } from '@/Contexts/AuthModalContext';
import UserAvatar from '@/Components/UserAvatar';
import { useStartBuilding } from '@/Contexts/StartBuildingContext';

export default function MobileBottomNav() {
    const { props, url } = usePage();
    const { auth } = props;
    const user = auth?.user;
    const isAuthenticated = Boolean(user);
    const { openLogin } = useAuthModal();
    const { openStartBuilding } = useStartBuilding();
    const unreadChatPeople = Number(auth?.chatUnreadPeople || 0);

    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        setIsUserMenuOpen(false);
    }, [url]);

    const isActive = (path) => url === path || url.startsWith(`${path}/`);

    const handleSellClick = (e) => {
        e.preventDefault();
        if (!isAuthenticated) {
            openLogin();
        } else {
            router.visit(route('sell.create'));
        }
    };

    const handleLogout = () => {
        setIsUserMenuOpen(false);
        router.post(route('logout'));
    };

    return (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#e5e5e5] px-2.5 py-2 flex items-center justify-around shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
            {/* 1. Home */}
            <Link
                href="/"
                aria-label="Home"
                className={`flex-1 flex flex-col items-center gap-0.5 text-[11px] font-medium transition-colors ${
                    url === '/' ? 'text-[#43ACE9]' : 'text-[#4B5563] hover:text-[#43ACE9]'
                }`}
            >
                <i className="fa-solid fa-house text-[18px]" aria-hidden="true" />
                <span>Home</span>
            </Link>

            {/* 2. Chat */}
            {isAuthenticated ? (
                <Link
                    href={route('chat.index')}
                    aria-label="Chat"
                    className={`flex-1 flex flex-col items-center gap-0.5 text-[11px] font-medium transition-colors ${
                        isActive('/chat') ? 'text-[#43ACE9]' : 'text-[#4B5563] hover:text-[#43ACE9]'
                    }`}
                >
                    <span className="relative inline-flex items-center justify-center w-6 h-[22px]">
                        <i className="fa-solid fa-comment-dots text-[18px]" aria-hidden="true" />
                        {unreadChatPeople > 0 && (
                            <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#43ACE9] text-white text-[9px] font-bold leading-4 text-center ring-2 ring-white">
                                {unreadChatPeople > 99 ? '99+' : unreadChatPeople}
                            </span>
                        )}
                    </span>
                    <span>Chat</span>
                </Link>
            ) : (
                <button
                    type="button"
                    onClick={openLogin}
                    aria-label="Chat"
                    className="flex-1 flex flex-col items-center gap-0.5 text-[11px] font-medium text-[#4B5563] hover:text-[#43ACE9] transition-colors cursor-pointer"
                >
                    <i className="fa-solid fa-comment-dots text-[18px]" aria-hidden="true" />
                    <span>Chat</span>
                </button>
            )}

            {/* 3. Sell */}
            <button
                type="button"
                onClick={handleSellClick}
                aria-label="Sell"
                className={`flex-1 flex flex-col items-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    isActive('/sell') ? 'text-[#43ACE9]' : 'text-[#4B5563] hover:text-[#43ACE9]'
                }`}
            >
                <i className="fa-solid fa-plus text-[18px]" aria-hidden="true" />
                <span>Sell</span>
            </button>

            {/* 4. Marketplace */}
            <Link
                href="/marketplace"
                aria-label="Marketplace"
                className={`flex-1 flex flex-col items-center gap-0.5 text-[11px] font-medium transition-colors ${
                    isActive('/marketplace') ? 'text-[#43ACE9]' : 'text-[#4B5563] hover:text-[#43ACE9]'
                }`}
            >
                <i className="fa-solid fa-store text-[18px]" aria-hidden="true" />
                <span>Explore</span>
            </Link>

            {/* 5. Profile */}
            {isAuthenticated ? (
                <div className="flex-1 relative flex justify-center" ref={menuRef}>
                    <button
                        type="button"
                        onClick={() => setIsUserMenuOpen((prev) => !prev)}
                        aria-label="Profile"
                        className={`flex flex-col items-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            isUserMenuOpen ? 'text-[#43ACE9]' : 'text-[#4B5563] hover:text-[#43ACE9]'
                        }`}
                    >
                        <UserAvatar
                            src={user.profile_pic}
                            name={user.name}
                            sizeClass="h-6 w-6"
                            textSizeClass="text-[10px]"
                        />
                        <span>Profile</span>
                    </button>

                    {isUserMenuOpen && (
                        <div className="fixed left-3 right-3 bottom-[68px] rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden z-50">
                            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/70">
                                <div className="text-sm font-bold text-[#23262F] truncate">{user.name}</div>
                                <div className="text-xs text-gray-500 truncate">{user.email || user.phone}</div>
                            </div>

                            <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-100">
                                <Link
                                    href={route('my-listings')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <img src="/assets/images/mainListing.svg" alt="" className="w-[18px] h-[18px] shrink-0" />
                                    <span>My Listings</span>
                                </Link>
                                <Link
                                    href={route('bids.index')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <img src="/assets/images/myBids.svg" alt="" className="w-[18px] h-[18px] shrink-0" />
                                    <span>My Bids</span>
                                </Link>
                                <Link
                                    href={route('orders.index')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <i className="fa-solid fa-box-open w-[18px] text-center text-[16px] text-[#23262F]" aria-hidden="true" />
                                    <span>My Orders</span>
                                </Link>
                                <Link
                                    href={route('favorites.index')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <img src="/assets/images/setting-heart.svg" alt="" className="w-[18px] h-[18px] shrink-0" />
                                    <span>My Favorites</span>
                                </Link>
                                <Link
                                    href={route('buyer-requests.index')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <i className="fa-solid fa-clipboard-list w-[18px] text-center text-[16px] text-[#23262F]" aria-hidden="true" />
                                    <span>Buyer Requests</span>
                                </Link>
                                <Link
                                    href={route('seller.buyer-requests.browse')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <i className="fa-solid fa-handshake w-[18px] text-center text-[16px] text-[#23262F]" aria-hidden="true" />
                                    <span>Request Leads</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsUserMenuOpen(false);
                                        openStartBuilding();
                                    }}
                                    className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50 cursor-pointer"
                                >
                                    <i className="fa-solid fa-helmet-safety w-[18px] text-center text-[16px] text-[#43ACE9]" aria-hidden="true" />
                                    <span>Start Building</span>
                                </button>
                                <Link
                                    href={route('profile.edit')}
                                    onClick={() => setIsUserMenuOpen(false)}
                                    className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                >
                                    <i className="fa-solid fa-gear w-[18px] text-center text-[16px] text-[#23262F]" aria-hidden="true" />
                                    <span>Account Settings</span>
                                </Link>
                                {auth?.canAccessAdmin && (
                                    <Link
                                        href={route('admin.dashboard')}
                                        onClick={() => setIsUserMenuOpen(false)}
                                        className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-gray-50"
                                    >
                                        <i className="fa-solid fa-gauge-high w-[18px] text-center text-[15px] text-[#23262F]" aria-hidden="true" />
                                        <span>Admin Panel</span>
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#23262F] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                    <img src="/assets/images/logout.svg" alt="" className="w-[18px] h-[18px] shrink-0" />
                                    <span>Log Out</span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={openLogin}
                    aria-label="Profile"
                    className="flex-1 flex flex-col items-center gap-0.5 text-[11px] font-medium text-[#4B5563] hover:text-[#43ACE9] transition-colors cursor-pointer"
                >
                    <i className="fa-regular fa-user text-[18px]" aria-hidden="true" />
                    <span>Profile</span>
                </button>
            )}
        </nav>
    );
}
