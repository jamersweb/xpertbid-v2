import React, { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import UserAvatar from '@/Components/UserAvatar';
import SearchModal from '@/Components/SearchModal';
import useUnreadChatPeople from '@/hooks/useUnreadChatPeople';
import { useAuthModal } from '@/Contexts/AuthModalContext';
import CartPopup from '@/Components/CartPopup';
import { useStartBuilding } from '@/Contexts/StartBuildingContext';

export default function Header({ onSearchFocus }) {
    const { auth, navCategories = [] } = usePage().props;
    const user = auth?.user;
    const { openLogin, openRegister } = useAuthModal();
    const { openStartBuilding } = useStartBuilding();

    const [searchQuery, setSearchQuery] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [categoriesOpen, setCategoriesOpen] = useState(false);
    const [requestOpen, setRequestOpen] = useState(false);
    const [activeRootId, setActiveRootId] = useState(navCategories[0]?.id || null);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const unreadChatCount = useUnreadChatPeople();
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [mobileExpandedCat, setMobileExpandedCat] = useState(null);

    const catDropdownRef = useRef(null);
    const requestDropdownRef = useRef(null);
    const userMenuRef = useRef(null);

    useEffect(() => {
        if (!activeRootId && navCategories.length > 0) {
            setActiveRootId(navCategories[0].id);
        }
    }, [navCategories, activeRootId]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (catDropdownRef.current && !catDropdownRef.current.contains(e.target)) {
                setCategoriesOpen(false);
            }
            if (requestDropdownRef.current && !requestDropdownRef.current.contains(e.target)) {
                setRequestOpen(false);
            }
            if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
                setUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const activeRoot = navCategories.find((c) => c.id === activeRootId) || navCategories[0];
    const activeSubs = activeRoot?.sub_categories || activeRoot?.subCategories || [];

    const handleLogout = () => {
        sessionStorage.removeItem('xb_sso_checked_at');
        setUserMenuOpen(false);
        setMobileDrawerOpen(false);
        router.post('/logout');
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (onSearchFocus) {
            onSearchFocus(searchQuery);
        }
    };

    return (
        <>
            <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
                    {/* Left: Logo + Categories */}
                    <div className="flex items-center gap-4 sm:gap-8">
                        <Link href="/" className="flex items-center shrink-0">
                            <img
                                src="/assets/images/xpertbuildlogo.png"
                                alt="XpertBuilds"
                                className="h-11 sm:h-12 w-auto object-contain"
                            />
                        </Link>

                        {/* Desktop Categories Mega Dropdown (clean text link matching xpertbid-v2) */}
                        <div className="relative hidden lg:block" ref={catDropdownRef}>
                            <button
                                type="button"
                                onClick={() => setCategoriesOpen((prev) => !prev)}
                                className="inline-flex items-center gap-2 py-2 text-[15px] font-medium text-gray-800 hover:text-black transition-colors"
                            >
                                <span>Categories</span>
                                <i className={`fa-solid fa-chevron-down text-xs text-gray-500 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`}></i>
                            </button>

                            {categoriesOpen && (
                                <div className="absolute left-0 top-full mt-2 w-[560px] rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden z-50 grid grid-cols-12">
                                    <div className="col-span-5 bg-gray-50 border-r border-gray-100 p-2 space-y-1">
                                        {navCategories.map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onMouseEnter={() => setActiveRootId(cat.id)}
                                                onClick={() => setActiveRootId(cat.id)}
                                                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between transition-colors ${
                                                    activeRoot?.id === cat.id
                                                        ? 'bg-black text-white'
                                                        : 'text-gray-700 hover:bg-white'
                                                }`}
                                            >
                                                <span className="truncate">{cat.name}</span>
                                                <i className="fa-solid fa-chevron-right text-[10px] opacity-60"></i>
                                            </button>
                                        ))}
                                    </div>
                                    <div className="col-span-7 p-4 max-h-80 overflow-y-auto">
                                        <div className="flex items-center justify-between mb-2">
                                            <Link
                                                href={activeRoot?.slug ? `/marketplace/${activeRoot.slug}` : '/marketplace'}
                                                onClick={() => setCategoriesOpen(false)}
                                                className="text-xs font-bold uppercase tracking-wider text-gray-500 hover:text-black"
                                            >
                                                {activeRoot?.name || 'Subcategories'}
                                            </Link>
                                            <Link
                                                href={activeRoot?.slug ? `/marketplace/${activeRoot.slug}` : '/marketplace'}
                                                onClick={() => setCategoriesOpen(false)}
                                                className="text-[11px] font-semibold text-[#43ACE9] hover:underline"
                                            >
                                                View All
                                            </Link>
                                        </div>
                                        {activeSubs.length === 0 ? (
                                            <p className="text-xs text-gray-400">No subcategories</p>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-1">
                                                {activeSubs.slice(0, 14).map((sub) => (
                                                    <Link
                                                        key={sub.id}
                                                        href={`/marketplace/${sub.slug}`}
                                                        onClick={() => setCategoriesOpen(false)}
                                                        className="px-2.5 py-1.5 rounded-lg text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 font-medium truncate"
                                                    >
                                                        {sub.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Desktop Request Dropdown (Reverse Marketplace) */}
                        <div className="relative hidden lg:block" ref={requestDropdownRef}>
                            <button
                                type="button"
                                onClick={() => setRequestOpen((prev) => !prev)}
                                className="inline-flex items-center gap-2 py-2 text-[15px] font-medium text-gray-800 hover:text-black transition-colors cursor-pointer"
                            >
                                <span>Request</span>
                                <i className={`fa-solid fa-chevron-down text-xs text-gray-500 transition-transform ${requestOpen ? 'rotate-180' : ''}`}></i>
                            </button>

                            {requestOpen && (
                                <div className="absolute left-0 top-full mt-2 w-52 rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden z-50 py-1.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setRequestOpen(false);
                                            if (!user) {
                                                openLogin();
                                            } else {
                                                router.visit(route('buyer-requests.create'));
                                            }
                                        }}
                                        className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 cursor-pointer"
                                    >
                                        <i className="fa-solid fa-pen-to-square text-xs text-[#43ACE9]" aria-hidden="true" />
                                        <span>Post Request</span>
                                    </button>
                                    <Link
                                        href={route('seller.buyer-requests.browse')}
                                        onClick={() => setRequestOpen(false)}
                                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                                    >
                                        <i className="fa-solid fa-list-check text-xs text-[#43ACE9]" aria-hidden="true" />
                                        <span>View Request</span>
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Search Icon + Chat + Auth + Sell Now (matching xpertbid-v2) */}
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setSearchOpen(true)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100 transition-colors"
                                aria-label="Search"
                                title="Search"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 20 20" fill="none">
                                    <path d="M9.58317 17.4998C13.9554 17.4998 17.4998 13.9554 17.4998 9.58317C17.4998 5.21092 13.9554 1.6665 9.58317 1.6665C5.21092 1.6665 1.6665 5.21092 1.6665 9.58317C1.6665 13.9554 5.21092 17.4998 9.58317 17.4998Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M18.3332 18.3332L16.6665 16.6665" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>

                            <CartPopup />

                            {user && (
                                <Link
                                    href={route('chat.index')}
                                    className="relative h-9 w-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-800 transition-colors"
                                    title="Messages"
                                >
                                    <i className="fa-regular fa-comment-dots text-[19px]" />
                                    {unreadChatCount > 0 && (
                                        <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center px-1">
                                            {unreadChatCount > 99 ? '99+' : unreadChatCount}
                                        </span>
                                    )}
                                </Link>
                            )}
                        </div>

                        {user ? (
                            <div className="relative" ref={userMenuRef}>
                                <button
                                    type="button"
                                    onClick={() => setUserMenuOpen((prev) => !prev)}
                                    className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 pl-1 pr-2.5 py-1 transition-colors cursor-pointer"
                                    aria-label={user.name || 'Account menu'}
                                >
                                    <UserAvatar src={user.profile_pic} name={user.name} sizeClass="h-7 w-7" textSizeClass="text-xs" />
                                    <i className="fa-solid fa-chevron-down text-[10px] text-gray-500"></i>
                                </button>

                                {userMenuOpen && (
                                    <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden z-50">
                                        <div className="px-4 py-3 border-b border-gray-100">
                                            <div className="text-sm font-bold text-gray-900 truncate">{user.name}</div>
                                            <div className="text-xs text-gray-500 truncate">{user.email || user.phone}</div>
                                        </div>
                                        <Link
                                            href={route('my-listings')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <img src="/assets/images/mainListing.svg" alt="My Listings" className="w-[18px] h-[18px] shrink-0" />
                                            <span>My Listings</span>
                                        </Link>
                                        <Link
                                            href={route('bids.index')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <img src="/assets/images/myBids.svg" alt="My Bids" className="w-[18px] h-[18px] shrink-0" />
                                            <span>My Bids</span>
                                        </Link>
                                        <Link
                                            href={route('orders.index')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#23262F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
                                                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                                                <line x1="3" y1="6" x2="21" y2="6" />
                                                <path d="M16 10a4 4 0 0 1-8 0" />
                                            </svg>
                                            <span>My Orders</span>
                                        </Link>
                                        <Link
                                            href={route('favorites.index')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <img src="/assets/images/setting-heart.svg" alt="My Favorites" className="w-[18px] h-[18px] shrink-0" />
                                            <span>My Favorites</span>
                                        </Link>
                                        <Link
                                            href={route('buyer-requests.index')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <i className="fa-solid fa-clipboard-list w-[18px] text-center text-[16px] text-[#23262F] shrink-0" aria-hidden="true"></i>
                                            <span>Buyer Requests</span>
                                        </Link>
                                        <Link
                                            href={route('seller.buyer-requests.browse')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <i className="fa-solid fa-handshake w-[18px] text-center text-[16px] text-[#23262F] shrink-0" aria-hidden="true"></i>
                                            <span>Request Leads</span>
                                        </Link>
                                        <Link
                                            href={route('profile.edit')}
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                        >
                                            <i className="fa-solid fa-gear w-[18px] text-center text-[16px] text-[#23262F] shrink-0" aria-hidden="true"></i>
                                            <span>Account Settings</span>
                                        </Link>
                                        {auth?.canAccessAdmin && (
                                            <Link
                                                href={route('admin.dashboard')}
                                                onClick={() => setUserMenuOpen(false)}
                                                className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-gray-50 border-b border-gray-100"
                                            >
                                                <i className="fa-solid fa-gauge-high w-[18px] text-center text-[15px] text-[#23262F] shrink-0" aria-hidden="true"></i>
                                                <span>Admin Panel</span>
                                            </Link>
                                        )}
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#23262F] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                        >
                                            <img src="/assets/images/logout.svg" alt="Log Out" className="w-[18px] h-[18px] shrink-0" />
                                            <span>Log Out</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={openLogin}
                                    className="px-1.5 py-2 text-[15px] font-semibold text-gray-800 hover:text-black transition-colors"
                                >
                                    Login
                                </button>
                                <button
                                    type="button"
                                    onClick={openRegister}
                                    className="rounded-lg border border-sky-400 bg-sky-400 px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-white hover:bg-sky-500 hover:border-sky-500 transition-colors"
                                >
                                    Sign Up
                                </button>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={openStartBuilding}
                            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-sky-400 bg-white hover:bg-sky-50 px-4 py-2.5 text-sm sm:text-[15px] font-semibold text-sky-500 transition-colors cursor-pointer"
                        >
                            Start Building
                        </button>

                        {user ? (
                            <Link
                                href={route('sell.create')}
                                className="hidden sm:inline-flex items-center rounded-lg bg-[#1F242D] hover:bg-black px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-white transition-colors"
                            >
                                Sell Now
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={openLogin}
                                className="hidden sm:inline-flex items-center rounded-lg bg-[#1F242D] hover:bg-black px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-white transition-colors"
                            >
                                Sell Now
                            </button>
                        )}
                    </div>
                </div>

            </header>

            <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

            {/* Mobile Slide-Over Drawer */}
            {mobileDrawerOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                        onClick={() => setMobileDrawerOpen(false)}
                    />
                    <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col overflow-hidden">
                        <div className="h-16 px-4 border-b border-gray-100 flex items-center justify-between">
                            <img
                                src="/assets/images/xpertbuildlogo.png"
                                alt="XpertBuilds"
                                className="h-8 w-auto object-contain"
                            />
                            <button
                                type="button"
                                onClick={() => setMobileDrawerOpen(false)}
                                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                                aria-label="Close menu"
                            >
                                <i className="fa-solid fa-xmark text-lg"></i>
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {user && (
                            <Link
                                href={route('chat.index')}
                                className="relative h-9 w-9 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-700 transition-colors"
                                title="Messages"
                            >
                                <i className="fa-regular fa-comment-dots text-sm" />
                                {unreadChatCount > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center px-1">
                                        {unreadChatCount > 99 ? '99+' : unreadChatCount}
                                    </span>
                                )}
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={openStartBuilding}
                            className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-sky-400 bg-white hover:bg-sky-50 px-4 py-2.5 text-sm sm:text-[15px] font-semibold text-sky-500 transition-colors cursor-pointer"
                        >
                            Start Building
                        </button>

                        {user ? (
                                <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 flex items-center gap-3">
                                    <UserAvatar src={user.profile_pic} name={user.name} sizeClass="h-10 w-10" textSizeClass="text-sm" />
                                    <div className="min-w-0">
                                        <div className="font-bold text-sm text-gray-900 truncate">{user.name}</div>
                                        <div className="text-xs text-gray-500 truncate">{user.email || user.phone}</div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMobileDrawerOpen(false);
                                            openLogin();
                                        }}
                                        className="rounded-xl border border-gray-300 py-2.5 text-sm font-semibold text-gray-800"
                                    >
                                        Login
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMobileDrawerOpen(false);
                                            openRegister();
                                        }}
                                        className="rounded-xl bg-black py-2.5 text-sm font-semibold text-white"
                                    >
                                        Sign Up
                                    </button>
                                </div>
                            )}

                            <div>
                                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                    Categories
                                </div>
                                <div className="space-y-1">
                                    {navCategories.map((cat) => {
                                        const subs = cat.sub_categories || cat.subCategories || [];
                                        const isOpen = mobileExpandedCat === cat.id;
                                        return (
                                            <div key={cat.id} className="rounded-xl border border-gray-100 overflow-hidden">
                                                <button
                                                    type="button"
                                                    onClick={() => setMobileExpandedCat(isOpen ? null : cat.id)}
                                                    className="w-full px-3 py-2.5 flex items-center justify-between text-sm font-semibold text-gray-800 bg-gray-50/70"
                                                >
                                                    <span>{cat.name}</span>
                                                    <i className={`fa-solid fa-chevron-down text-xs text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
                                                </button>
                                                {isOpen && subs.length > 0 && (
                                                    <div className="p-2 space-y-1 bg-white">
                                                        {subs.slice(0, 12).map((sub) => (
                                                            <Link
                                                                key={sub.id}
                                                                href={`/marketplace/${sub.slug}`}
                                                                onClick={() => setMobileDrawerOpen(false)}
                                                                className="block px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-blue-50 hover:text-blue-700"
                                                            >
                                                                {sub.name}
                                                            </Link>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {user && (
                                <div className="pt-2 border-t border-gray-100 space-y-2">
                                    <Link
                                        href={route('sell.create')}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                                    >
                                        <i className="fa-solid fa-plus text-xs"></i>
                                        <span>Sell Now</span>
                                    </Link>
                                    <Link
                                        href={route('my-listings')}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-100 text-[#23262F] text-sm font-semibold"
                                    >
                                        <img src="/assets/images/mainListing.svg" alt="My Listings" className="w-4 h-4 shrink-0" />
                                        <span>My Listings</span>
                                    </Link>
                                    <Link
                                        href={route('bids.index')}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-100 text-[#23262F] text-sm font-semibold"
                                    >
                                        <img src="/assets/images/myBids.svg" alt="My Bids" className="w-4 h-4 shrink-0" />
                                        <span>My Bids</span>
                                    </Link>
                                    <Link
                                        href={route('favorites.index')}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-100 text-[#23262F] text-sm font-semibold"
                                    >
                                        <img src="/assets/images/setting-heart.svg" alt="My Favorites" className="w-4 h-4 shrink-0" />
                                        <span>My Favorites</span>
                                    </Link>
                                    <Link
                                        href={route('buyer-requests.index')}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-100 text-[#23262F] text-sm font-semibold"
                                    >
                                        <i className="fa-solid fa-clipboard-list w-4 text-center text-sm text-[#23262F]"></i>
                                        <span>Buyer Requests</span>
                                    </Link>
                                    <Link
                                        href={route('seller.buyer-requests.browse')}
                                        onClick={() => setMobileDrawerOpen(false)}
                                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-100 text-[#23262F] text-sm font-semibold"
                                    >
                                        <i className="fa-solid fa-handshake w-4 text-center text-sm text-[#23262F]"></i>
                                        <span>Request Leads</span>
                                    </Link>
                                    {auth?.canAccessAdmin && (
                                        <Link
                                            href={route('admin.dashboard')}
                                            onClick={() => setMobileDrawerOpen(false)}
                                            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-semibold"
                                        >
                                            <i className="fa-solid fa-gauge-high text-xs"></i>
                                            <span>Admin Panel</span>
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-red-50 text-red-600 text-sm font-semibold"
                                    >
                                        <i className="fa-solid fa-right-from-bracket text-xs"></i>
                                        <span>Log Out</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

