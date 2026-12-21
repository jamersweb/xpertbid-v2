import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import PromoteListingModal from '@/Components/PromoteListingModal';

const statusBadgeStyle = (status, isDraft) => {
    if (isDraft) {
        return { label: 'Draft', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    }
    switch ((status || '').toLowerCase()) {
        case 'active':
            return { label: 'Active', cls: 'bg-[#E3F9E5] text-[#1B7C25] border-[#1B7C25]' };
        case 'inactive':
        case 'pending':
            return { label: 'Pending Approval', cls: 'bg-[#FFF4E5] text-[#B76E00] border-[#B76E00]' };
        case 'rejected':
        case 'decline':
            return { label: 'Rejected', cls: 'bg-[#FFEBEB] text-[#D32F2F] border-[#D32F2F]' };
        case 'sold':
        case 'sold_out':
            return { label: 'Sold Out', cls: 'bg-[#FFE4E6] text-[#BE123C] border-[#BE123C]' };
        case 'cancelled':
            return { label: 'Cancelled', cls: 'bg-gray-100 text-gray-500 border-gray-300' };
        default:
            return { label: status || 'Pending', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    }
};

const getDiscountInfo = (item) => {
    const base = Number(item.price || 0);
    const val = Number(item.discount_value || 0);
    if (!item.discount_type || val <= 0 || base <= 0) {
        return { hasDiscount: false, originalPrice: base, finalPrice: base, badgeText: '' };
    }
    if (item.discount_type === 'percent') {
        const finalPrice = Math.max(0, base - (base * val) / 100);
        return { hasDiscount: true, originalPrice: base, finalPrice, badgeText: `-${val}%` };
    }
    const finalPrice = Math.max(0, base - val);
    return { hasDiscount: true, originalPrice: base, finalPrice, badgeText: `-${val.toLocaleString()} PKR` };
};

const formatDateTime = (val) => {
    if (!val) return null;
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return null;
    return {
        date: d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
        time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
};

function MyListingRowCard({ item, isDraft = false, onDelete, onPromote }) {
    const coverImage = Array.isArray(item.images) && item.images[0] ? item.images[0] : null;
    const coverVideo = !coverImage && Array.isArray(item.videos) && item.videos[0] ? item.videos[0] : null;
    const isAuction = (item.list_type || '').toLowerCase() === 'auction';
    const discount = !isAuction ? getDiscountInfo(item) : { hasDiscount: false };
    const badge = statusBadgeStyle(item.status, isDraft);
    const endDate = formatDateTime(isDraft ? item.created_at : item.end_at);

    const editHref = isDraft
        ? route('listing-drafts.edit', item.id)
        : route('listings.edit', item.slug);

    return (
        <div
            className={`rounded-2xl bg-white border border-gray-200 p-4 sm:p-5 shadow-xs transition-all hover:border-gray-300 ${
                item.is_featured ? 'ring-1 ring-blue-500/30 border-blue-300' : ''
            }`}
        >
            <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
                {/* Left: Media + Details */}
                <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                    {/* Thumbnail */}
                    <div className="relative w-full sm:w-44 h-40 sm:h-32 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                        {discount.hasDiscount && (
                            <span className="absolute top-2 left-2 z-10 rounded bg-red-600/90 px-2 py-0.5 text-[11px] font-bold text-white">
                                {discount.badgeText}
                            </span>
                        )}
                        {coverImage ? (
                            <img
                                src={coverImage}
                                alt={item.title || 'Listing'}
                                className="w-full h-full object-cover"
                            />
                        ) : coverVideo ? (
                            <video
                                src={coverVideo}
                                controls
                                preload="metadata"
                                playsInline
                                className="w-full h-full object-cover bg-black"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs font-medium">
                                No Image
                            </div>
                        )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base sm:text-lg font-bold text-gray-900 truncate max-w-full">
                                    {item.title || (isDraft ? 'Untitled Draft' : 'Untitled Listing')}
                                </h3>
                                <span
                                    className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold capitalize ${badge.cls}`}
                                >
                                    {badge.label}
                                </span>
                                {!isDraft && item.status === 'active' && item.pending_changes && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                        <i className="fa-solid fa-clock text-[9px]" />
                                        Changes Pending Approval
                                    </span>
                                )}
                                {item.is_featured && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                        <i className="fa-solid fa-star text-[9px]" />
                                        Featured
                                    </span>
                                )}
                            </div>

                            <div className="text-xs text-gray-500 mt-1 truncate">
                                <span className="uppercase font-semibold text-gray-700">{item.list_type || 'normal'}</span>
                                {item.category?.name && ` · ${item.category.name}`}
                            </div>
                        </div>

                        {/* Bid / Price & Time / Purchase Mode */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-gray-100">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                    {isAuction ? 'Starting Bid' : 'Price'}
                                </p>
                                <div className="text-sm sm:text-base font-extrabold text-gray-900 mt-0.5">
                                    {isAuction ? (
                                        `${Number(item.minimum_bid || 0).toLocaleString()} PKR`
                                    ) : discount.hasDiscount ? (
                                        <span className="inline-flex items-center gap-2">
                                            <span className="line-through text-gray-400 text-xs font-semibold">
                                                {discount.originalPrice.toLocaleString()} PKR
                                            </span>
                                            <span className="text-red-600">
                                                {discount.finalPrice.toLocaleString()} PKR
                                            </span>
                                        </span>
                                    ) : (
                                        `${Number(item.price || 0).toLocaleString()} PKR`
                                    )}
                                </div>
                            </div>

                            <div>
                                {isAuction ? (
                                    <>
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                            {isDraft ? 'Created' : 'Ends in'}
                                        </p>
                                        <p className="text-xs sm:text-sm font-semibold text-gray-800 mt-0.5">
                                            {endDate ? `${endDate.date} at ${endDate.time}` : 'Not set'}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                            Buyer Action &amp; Stock
                                        </p>
                                        <p className="text-xs sm:text-sm font-semibold text-gray-800 mt-0.5">
                                            {item.purchase_mode === 'whatsapp' ? 'WhatsApp Support' : 'Direct Checkout'}
                                            {item.stock !== null && item.stock !== undefined ? ` · Stock: ${item.stock}` : ''}
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right: Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-gray-100">
                    {!isDraft && item.status === 'active' && (
                        item.is_featured ? (
                            <span
                                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-700"
                                title={item.featured_until ? `Featured until ${new Date(item.featured_until).toLocaleDateString()}` : 'Currently Featured'}
                            >
                                <i className="fa-solid fa-star text-xs" />
                                Featured
                            </span>
                        ) : (
                            <button
                                type="button"
                                onClick={onPromote}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B82F6] hover:bg-blue-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                            >
                                <i className="fa-solid fa-star text-xs" />
                                Promote
                            </button>
                        )
                    )}
                    {!isDraft && ['active', 'awarded', 'ended', 'closed', 'sold'].includes((item.status || '').toLowerCase()) && (
                        <Link
                            href={route('product.show', item.slug)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-black hover:bg-gray-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors"
                        >
                            <i className="fa-solid fa-eye text-xs" />
                            View
                        </Link>
                    )}
                    <Link
                        href={editHref}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors"
                    >
                        <i className="fa-solid fa-pen-to-square text-xs" />
                        {isDraft ? 'Resume Draft' : 'Edit'}
                    </Link>

                    <button
                        type="button"
                        onClick={onDelete}
                        className="inline-flex items-center justify-center rounded-xl bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors"
                        title={isDraft ? 'Delete Draft' : 'Cancel / Delete Listing'}
                    >
                        <i className="fa-solid fa-trash" />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function MyListings({ listings = [], drafts = [] }) {
    const [confirmTarget, setConfirmTarget] = useState(null);
    const [promoteTarget, setPromoteTarget] = useState(null);
    const [processing, setProcessing] = useState(false);

    const cancelListing = (item) => {
        setConfirmTarget({
            title: 'Cancel & Remove Listing?',
            message: `Are you sure you want to remove "${item.title || 'this listing'}"? It will be removed from your listings.`,
            confirmText: 'Yes, Remove',
            onConfirm: () => {
                setProcessing(true);
                router.post(route('listings.cancel', item.slug), {}, {
                    onFinish: () => {
                        setProcessing(false);
                        setConfirmTarget(null);
                    },
                });
            },
        });
    };

    const deleteDraft = (draft) => {
        setConfirmTarget({
            title: 'Delete Saved Draft?',
            message: `Are you sure you want to permanently delete "${draft.title || 'Untitled Draft'}"?`,
            confirmText: 'Yes, Delete Draft',
            onConfirm: () => {
                setProcessing(true);
                router.post(route('listing-drafts.cancel', draft.id), {}, {
                    onFinish: () => {
                        setProcessing(false);
                        setConfirmTarget(null);
                    },
                });
            },
        });
    };

    return (
        <AppLayout title="My Listings">
            <div className="bg-[#F4F6F9] min-h-[calc(100vh-80px)] py-6 sm:py-8">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-8">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-extrabold text-gray-900">My Listings</h1>
                            <p className="text-sm text-gray-500 mt-0.5">
                                Manage your listings, track approvals, and resume saved drafts.
                            </p>
                        </div>
                        <Link
                            href={route('sell.create')}
                            className="inline-flex items-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
                        >
                            <i className="fa-solid fa-plus text-xs" />
                            Post New Listing
                        </Link>
                    </div>

                    {/* Saved Drafts (1 per row) */}
                    {drafts.length > 0 && (
                        <div className="space-y-3">
                            <h2 className="text-base font-bold text-gray-900">
                                Saved Drafts ({drafts.length})
                            </h2>
                            <div className="space-y-4">
                                {drafts.map((d) => (
                                    <MyListingRowCard
                                        key={`draft-${d.id}`}
                                        item={d}
                                        isDraft
                                        onDelete={() => deleteDraft(d)}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Submitted Listings (1 per row) */}
                    <div className="space-y-3">
                        <h2 className="text-base font-bold text-gray-900">
                            Submitted Listings ({listings.length})
                        </h2>
                        {listings.length === 0 ? (
                            <div className="rounded-2xl bg-white border border-gray-200 p-10 text-center text-sm text-gray-500">
                                You haven&apos;t posted any listings yet.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {listings.map((item) => (
                                    <MyListingRowCard
                                        key={`listing-${item.id}`}
                                        item={item}
                                        onDelete={() => cancelListing(item)}
                                        onPromote={() => setPromoteTarget(item)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <PromoteListingModal
                open={Boolean(promoteTarget)}
                listing={promoteTarget}
                onClose={() => setPromoteTarget(null)}
            />

            <ConfirmModal
                open={Boolean(confirmTarget)}
                title={confirmTarget?.title}
                message={confirmTarget?.message}
                confirmText={confirmTarget?.confirmText}
                processing={processing}
                onConfirm={confirmTarget?.onConfirm}
                onCancel={() => !processing && setConfirmTarget(null)}
            />
        </AppLayout>
    );
}
