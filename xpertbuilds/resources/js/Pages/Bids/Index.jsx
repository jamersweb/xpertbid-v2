import React from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import CountdownTimer from '@/Components/CountdownTimer';
import UserAvatar from '@/Components/UserAvatar';

const WHATSAPP_SUPPORT_NUMBER = '923022113202';

export default function MyBidsIndex({ listings, activeTab = 'active' }) {
    const items = listings?.data || [];

    const switchTab = (tab) => {
        router.get(route('bids.index'), { status: tab }, { preserveState: true, replace: true });
    };

    const tabs = [
        {
            id: 'active',
            label: 'Active Bids',
            imageSrc: '/assets/images/active_bids.png',
            emptyText: 'You have no active bids yet.',
        },
        {
            id: 'won',
            label: 'Won Auctions',
            imageSrc: '/assets/images/won_bids.png',
            emptyText: "You haven't won any auctions yet.",
        },
        {
            id: 'lost',
            label: 'Lost Auctions',
            imageSrc: '/assets/images/lost_bids.png',
            emptyText: "You haven't lost any auctions yet.",
        },
    ];
    const currentTab = tabs.find((t) => t.id === activeTab) || tabs[0];

    return (
        <AppLayout title="My Bids">
            <div className="bg-white min-h-[calc(100vh-80px)] py-6 sm:py-8">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
                    {/* Segmented 3-Tab Bar matching xpertbid-v2 */}
                    <div className="rounded-2xl bg-[#F4F6F9] p-1.5 grid grid-cols-3 gap-1.5">
                        {tabs.map((t) => {
                            const isActive = activeTab === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => switchTab(t.id)}
                                    className={`rounded-xl py-2.5 px-3 text-xs sm:text-sm transition-all text-center ${
                                        isActive
                                            ? 'bg-white text-[#111827] font-bold shadow-xs'
                                            : 'text-gray-500 hover:text-gray-800 font-semibold'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* 4-Column Card Grid matching xpertbid-v2 */}
                    {items.length === 0 ? (
                        <div className="py-12 flex flex-col items-center justify-center min-h-[300px]">
                            <img
                                src={currentTab.imageSrc}
                                alt={currentTab.id}
                                className="mb-4 max-w-[180px] h-auto"
                            />
                            <p className="text-[#777E91] text-base font-medium text-center">
                                {currentTab.emptyText}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {items.map((item) => {
                                const coverImage = Array.isArray(item.images) && item.images[0] ? item.images[0] : null;
                                const coverVideo = !coverImage && Array.isArray(item.videos) && item.videos[0] ? item.videos[0] : null;
                                const highest = Number(item.bids_max_bid_amount || item.minimum_bid || 0);
                                const myBid = Number(item.my_highest_bid || 0);
                                const isLeading = myBid > 0 && myBid >= highest;

                                const whatsappHref = `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=${encodeURIComponent(
                                    `Hi XpertBuilds Support, I won the auction "${item.title}" with a bid of ${Number(item.winning_bid_amount || highest).toLocaleString()} PKR.`
                                )}`;

                                return (
                                    <div
                                        key={item.id}
                                        className="w-full rounded-2xl bg-white p-3.5 shadow-[0_2px_16px_rgba(15,23,42,0.06)] border border-gray-100 flex flex-col"
                                    >
                                        {/* Image / Video Thumbnail */}
                                        <Link
                                            href={route('product.show', item.slug)}
                                            className="relative h-44 rounded-xl overflow-hidden bg-gray-100 mb-3 block"
                                        >
                                            {coverImage ? (
                                                <img
                                                    src={coverImage}
                                                    alt={item.title}
                                                    className="w-full h-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : coverVideo ? (
                                                <video
                                                    src={coverVideo}
                                                    preload="metadata"
                                                    muted
                                                    playsInline
                                                    className="w-full h-full object-cover bg-black"
                                                />
                                            ) : (
                                                <img
                                                    src="/assets/images/newwban1.webp"
                                                    alt={item.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            )}

                                            {/* Top-right Status Pill */}
                                            <div className="absolute top-2.5 right-2.5 z-10">
                                                {activeTab === 'active' && (
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow ${
                                                            isLeading
                                                                ? 'bg-emerald-600 text-white'
                                                                : 'bg-amber-500 text-white'
                                                        }`}
                                                    >
                                                        {isLeading ? 'Leading' : 'Outbid'}
                                                    </span>
                                                )}
                                                {activeTab === 'won' && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                                                        <i className="fa-solid fa-trophy text-[9px]" />
                                                        Won
                                                    </span>
                                                )}
                                                {activeTab === 'lost' && (
                                                    <span className="inline-flex items-center rounded-full bg-gray-800/80 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                                        Ended
                                                    </span>
                                                )}
                                            </div>

                                            {/* Bottom Countdown on Active Tab */}
                                            {activeTab === 'active' && item.end_at && (
                                                <div className="absolute bottom-2 left-2 z-10">
                                                    <CountdownTimer endDate={item.end_at} compact />
                                                </div>
                                            )}
                                        </Link>

                                        {/* Seller Row + Featured Badge */}
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <UserAvatar
                                                    src={item.user?.profile_pic}
                                                    name={item.user?.name || 'Seller'}
                                                    sizeClass="h-6 w-6"
                                                    textSizeClass="text-[10px]"
                                                />
                                                <span className="text-xs font-medium text-gray-700 truncate">
                                                    {item.user?.name || 'XpertBuilds Seller'}
                                                </span>
                                                {item.user?.is_verified && (
                                                    <i className="fa-solid fa-circle-check text-[#2563EB] text-xs shrink-0" title="Verified" />
                                                )}
                                            </div>
                                            {item.is_featured && (
                                                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                                                    Featured
                                                </span>
                                            )}
                                        </div>

                                        {/* Title */}
                                        <Link href={route('product.show', item.slug)}>
                                            <h3 className="text-[15px] font-extrabold text-[#1D2433] uppercase tracking-tight line-clamp-1 mb-3 hover:underline">
                                                {item.title}
                                            </h3>
                                        </Link>

                                        {/* Bottom Price + CTA */}
                                        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
                                            <div>
                                                <div className="text-[11px] text-gray-400 font-medium">
                                                    {activeTab === 'won' ? 'Winning Bid' : 'Current Bid'}
                                                </div>
                                                <div className="text-sm font-extrabold text-[#1D2433]">
                                                    {Number(activeTab === 'won' ? (item.winning_bid_amount || highest) : highest).toLocaleString()} PKR
                                                </div>
                                                <div className="text-[10px] text-gray-400">
                                                    Your bid: {myBid.toLocaleString()} PKR
                                                </div>
                                            </div>

                                            {activeTab === 'won' ? (
                                                <Link
                                                    href={route('checkout.index', { auction_id: item.id })}
                                                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shrink-0"
                                                >
                                                    Proceed to Checkout
                                                </Link>
                                            ) : (
                                                <Link
                                                    href={route('product.show', item.slug)}
                                                    className="rounded-lg bg-[#1F242D] hover:bg-black px-3.5 py-2 text-xs font-bold text-white shrink-0"
                                                >
                                                    {activeTab === 'active' ? 'Place Bid' : 'View'}
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
