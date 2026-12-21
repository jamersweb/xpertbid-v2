import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import CountdownTimer from '@/Components/CountdownTimer';
import UserAvatar from '@/Components/UserAvatar';
import MarketplaceCard from '@/Components/Marketplace/MarketplaceCard';
import FavoriteToggleButton from '@/Components/FavoriteToggleButton';
import HomeListingSection from '@/Components/HomeListingSection';
import { useCart } from '@/Contexts/CartContext';

const WHATSAPP_SUPPORT_NUMBER = '923022113202';

const resolveMediaUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
        return path;
    }
    return `/storage/${path}`;
};

const formatFieldLabel = (key, fieldLabels = {}) => {
    if (fieldLabels[key]) return fieldLabels[key];
    return String(key)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

const computeDiscounted = (basePrice, discountType, discountValue) => {
    const base = Number(basePrice || 0);
    const val = Number(discountValue || 0);
    if (!discountType || val <= 0 || base <= 0) {
        return { hasDiscount: false, original: base, final: base, badge: '' };
    }
    if (discountType === 'percent') {
        return {
            hasDiscount: true,
            original: base,
            final: Math.max(0, base - (base * val) / 100),
            badge: `-${val}%`,
        };
    }
    return {
        hasDiscount: true,
        original: base,
        final: Math.max(0, base - val),
        badge: `-${val.toLocaleString()} PKR`,
    };
};

function AccordionSection({ title, defaultOpen = false, badge = null, children }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="rounded-2xl bg-white border border-gray-200/80 overflow-hidden shadow-2xs">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className="w-full flex items-center justify-between px-5 sm:px-6 py-4 text-left hover:bg-gray-50/70 transition-colors"
            >
                <div className="flex items-center gap-2.5">
                    <span className="text-base font-bold text-gray-900">{title}</span>
                    {badge !== null && (
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
                            {badge}
                        </span>
                    )}
                </div>
                <i className={`fa-solid ${open ? 'fa-chevron-up' : 'fa-chevron-down'} text-xs text-gray-500`} />
            </button>
            {open && <div className="px-5 sm:px-6 pb-5 pt-1 border-t border-gray-100">{children}</div>}
        </div>
    );
}

export default function ProductShow({
    listing,
    highestBid = 0,
    bids = [],
    fieldLabels = {},
    related = [],
}) {
    const { auth, currencies = [], errors = {}, flash = {} } = usePage().props;
    const currentUser = auth?.user;
    const isOwner = Boolean(currentUser && Number(currentUser.id) === Number(listing.user_id));

    const [currency, setCurrency] = useState('PKR');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const read = () => {
            const saved = localStorage.getItem('xb_currency');
            if (saved && ['PKR', 'AED', 'USD'].includes(saved)) {
                setCurrency(saved);
            }
        };
        read();
        window.addEventListener('storage', read);
        const timer = setInterval(read, 1000);
        return () => {
            window.removeEventListener('storage', read);
            clearInterval(timer);
        };
    }, []);

    const formatAmount = (pkrAmount) => {
        const pkr = Number(pkrAmount || 0);
        if (currency === 'PKR') {
            return `${Math.round(pkr).toLocaleString()} PKR`;
        }
        const match = (currencies || []).find((c) => String(c.code).toUpperCase() === currency);
        const rate = Number(match?.rate_to_pkr || 0);
        if (rate > 0) {
            const converted = pkr / rate;
            return `${converted.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
        }
        return `${Math.round(pkr).toLocaleString()} PKR`;
    };

    // Media gallery (images + videos)
    const mediaItems = useMemo(() => {
        const imgs = (Array.isArray(listing.images) ? listing.images : []).map((src) => ({
            type: 'image',
            src: resolveMediaUrl(src),
        }));
        const vids = (Array.isArray(listing.videos) ? listing.videos : []).map((src) => ({
            type: 'video',
            src: resolveMediaUrl(src),
        }));
        return [...imgs, ...vids];
    }, [listing.images, listing.videos]);

    const [activeMediaIdx, setActiveMediaIdx] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const activeMedia = mediaItems[activeMediaIdx] || null;

    const prevMedia = () => {
        if (!mediaItems.length) return;
        setActiveMediaIdx((i) => (i - 1 + mediaItems.length) % mediaItems.length);
    };

    const nextMedia = () => {
        if (!mediaItems.length) return;
        setActiveMediaIdx((i) => (i + 1) % mediaItems.length);
    };

    useEffect(() => {
        if (!lightboxOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape') setLightboxOpen(false);
            if (e.key === 'ArrowLeft') prevMedia();
            if (e.key === 'ArrowRight') nextMedia();
        };
        window.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [lightboxOpen, mediaItems.length]);

    // Variations for normal listing
    const variations = Array.isArray(listing.variations) ? listing.variations : [];
    const [selectedVarIdx, setSelectedVarIdx] = useState(variations.length > 0 ? 0 : -1);
    const activeVar = selectedVarIdx >= 0 ? variations[selectedVarIdx] : null;

    const effectiveBasePrice = activeVar?.price ? Number(activeVar.price) : Number(listing.price || 0);
    const effectiveDiscount = computeDiscounted(
        effectiveBasePrice,
        activeVar?.discount_type || listing.discount_type,
        activeVar?.discount_value ?? listing.discount_value
    );
    const effectiveStock = activeVar?.stock !== undefined && activeVar?.stock !== ''
        ? Number(activeVar.stock)
        : listing.stock;

    // Auction state
    const isAuction = listing.list_type === 'auction';
    const isAwarded = listing.status === 'awarded';
    const isEnded = ['ended', 'closed'].includes(listing.status) ||
        (listing.end_at && new Date(listing.end_at).getTime() <= Date.now());
    const isNotStarted = listing.start_at && new Date(listing.start_at).getTime() > Date.now();
    const canPlaceBid = isAuction && listing.status === 'active' && !isEnded && !isNotStarted;

    const minAllowedPkr = highestBid > 0
        ? Math.floor(highestBid) + 1
        : Math.max(1, Math.ceil(Number(listing.minimum_bid || 1)));

    const [bidAmountPkr, setBidAmountPkr] = useState('');
    const [confirmBidOpen, setConfirmBidOpen] = useState(false);
    const [bidding, setBidding] = useState(false);
    const [bidClientError, setBidClientError] = useState('');
    const [checkoutInfoOpen, setCheckoutInfoOpen] = useState(false);
    const { addToCart } = useCart();
    const [cartQty, setCartQty] = useState(1);
    const [cartBusy, setCartBusy] = useState(false);
    const [cartNotice, setCartNotice] = useState('');

    const handleAddToCart = async (goCheckout = false) => {
        if (effectiveStock !== null && effectiveStock !== undefined && effectiveStock <= 0) {
            setCartNotice('Out of stock.');
            return;
        }
        setCartBusy(true);
        setCartNotice('');
        const ok = await addToCart(
            {
                ...listing,
                stock: effectiveStock,
            },
            {
                variationName: activeVar?.name || null,
                quantity: cartQty,
                unitPrice: effectiveDiscount.final,
                redirectToCheckout: goCheckout,
            }
        );
        setCartBusy(false);
        if (ok && !goCheckout) {
            setCartNotice('Added to cart!');
            setTimeout(() => setCartNotice(''), 3000);
        }
    };

    // Auto-refresh bids every 15s for active auctions
    useEffect(() => {
        if (!canPlaceBid) return undefined;
        const id = setInterval(() => {
            if (document.visibilityState === 'visible') {
                router.reload({ only: ['bids', 'highestBid', 'listing'], preserveScroll: true, preserveState: true });
            }
        }, 15000);
        return () => clearInterval(id);
    }, [canPlaceBid]);

    const openLoginModal = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('xb-open-auth', { detail: 'login' }));
        }
    };

    const handleOpenBidConfirm = (e) => {
        e.preventDefault();
        if (!currentUser) {
            openLoginModal();
            return;
        }
        const num = Number(bidAmountPkr);
        if (!num || Number.isNaN(num) || num < minAllowedPkr) {
            setBidClientError(`Bid must be at least ${minAllowedPkr.toLocaleString()} PKR.`);
            return;
        }
        setBidClientError('');
        setConfirmBidOpen(true);
    };

    const submitBid = () => {
        setBidding(true);
        router.post(
            route('bids.store'),
            {
                listing_id: listing.id,
                bid_amount: Number(bidAmountPkr),
                currency: 'PKR',
            },
            {
                preserveScroll: true,
                onSuccess: () => setBidAmountPkr(''),
                onFinish: () => {
                    setBidding(false);
                    setConfirmBidOpen(false);
                },
            }
        );
    };

    const handleShare = async () => {
        const url = window.location.href;
        if (navigator.share) {
            try {
                await navigator.share({ title: listing.title, url });
                return;
            } catch {
                // fallback to clipboard
            }
        }
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore
        }
    };

    const features =
        listing.category_features && typeof listing.category_features === 'object'
            ? Object.entries(listing.category_features).filter(([, v]) => v !== null && v !== '')
            : [];

    const [startingChat, setStartingChat] = useState(false);

    const handleChatWithSeller = async () => {
        if (!currentUser) {
            openLoginModal();
            return;
        }
        if (isOwner || startingChat) return;
        setStartingChat(true);
        try {
            const res = await axios.post(route('chat.initiate'), {
                user_id: listing.user_id,
                product_id: listing.id,
            });
            if (res.data?.id) {
                router.visit(route('chat.open', res.data.id));
            }
        } catch {
            // ignore
        } finally {
            setStartingChat(false);
        }
    };

    const whatsappHref = `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=${encodeURIComponent(
        `Hi XpertBuilds Support, I'm interested in "${listing.title}" (${typeof window !== 'undefined' ? window.location.href : ''}).`
    )}`;

    return (
        <AppLayout title={listing.meta_title || listing.title}>
            <Head>
                {listing.meta_description && <meta name="description" content={listing.meta_description} />}
                {listing.robots && <meta name="robots" content={listing.robots} />}
                {listing.canonical_url && <link rel="canonical" href={listing.canonical_url} />}
            </Head>

            <div className="bg-[#F8FAFC] min-h-[calc(100vh-80px)] py-5 sm:py-8 overflow-x-hidden">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
                    {/* Validation Errors */}
                    {(errors?.bid_amount || errors?.listing_id) && (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                            {errors?.bid_amount || errors?.listing_id}
                        </div>
                    )}

                    {/* Top Bar matching xpertbid-v2: Back + "Product Detail" | Views + Share */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-1">
                        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                            <button
                                type="button"
                                onClick={() => (window.history.length > 1 ? window.history.back() : router.visit('/'))}
                                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#EDEDED] hover:bg-[#E2E2E2] flex items-center justify-center text-gray-800 transition-colors shrink-0"
                                aria-label="Go back"
                            >
                                <i className="fa-solid fa-chevron-left text-xs" />
                            </button>
                            <h2 className="text-lg sm:text-2xl font-bold text-[#1D2433] tracking-tight whitespace-nowrap">Product Detail</h2>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-3">
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D6EEFF] px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-[#1E88E5]">
                                <i className="fa-regular fa-eye text-sm" />
                                {Number(listing.views || 0).toLocaleString()}
                            </span>
                            <FavoriteToggleButton listingId={listing.id} variant="pill" />
                            <button
                                type="button"
                                onClick={handleShare}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFEFEF] hover:bg-[#E4E4E4] px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-[#1D2433] transition-colors cursor-pointer"
                            >
                                <i className="fa-solid fa-share-nodes text-sm text-[#1D2433]" />
                                {copied ? 'Copied!' : 'Share'}
                            </button>
                        </div>
                    </div>

                    {/* Main Unified White Card (matching xpertbid-v2) */}
                    <div className="rounded-3xl bg-white border border-gray-200/80 shadow-[0_4px_24px_rgba(15,23,42,0.04)] p-4 sm:p-7 lg:p-8">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
                            {/* Left 6 Columns: Media Slider + Floating Countdown */}
                            <div className="lg:col-span-6 space-y-3">
                                <div className="relative rounded-2xl overflow-hidden bg-gray-100 h-72 sm:h-[400px] lg:h-[430px] flex items-center justify-center">
                                    {/* Top-left Status Badges */}
                                    <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-2">
                                        {isAwarded && (
                                            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow">
                                                AWARDED
                                            </span>
                                        )}
                                        {listing.is_featured && (
                                            <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white shadow">
                                                Featured
                                            </span>
                                        )}
                                        {!isAuction && effectiveDiscount.hasDiscount && (
                                            <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow">
                                                {effectiveDiscount.badge}
                                            </span>
                                        )}
                                    </div>

                                    {activeMedia ? (
                                        activeMedia.type === 'video' ? (
                                            <video
                                                key={activeMedia.src}
                                                src={activeMedia.src}
                                                controls
                                                playsInline
                                                className="w-full h-full object-contain bg-black"
                                            />
                                        ) : (
                                            <img
                                                src={activeMedia.src}
                                                alt={listing.title}
                                                onClick={() => setLightboxOpen(true)}
                                                className="w-full h-full object-cover cursor-zoom-in"
                                            />
                                        )
                                    ) : (
                                        <img
                                            src="/assets/images/newwban1.webp"
                                            alt={listing.title}
                                            className="w-full h-full object-cover"
                                        />
                                    )}

                                    {mediaItems.length > 0 && activeMedia?.type !== 'video' && (
                                        <button
                                            type="button"
                                            onClick={() => setLightboxOpen(true)}
                                            aria-label="View full screen"
                                            className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                                        >
                                            <i className="fa-solid fa-expand text-xs" />
                                        </button>
                                    )}

                                    {/* Left / Right Carousel Arrows */}
                                    {mediaItems.length > 1 && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={prevMedia}
                                                aria-label="Previous media"
                                                className="absolute left-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                                            >
                                                <i className="fa-solid fa-chevron-left text-xs" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={nextMedia}
                                                aria-label="Next media"
                                                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
                                            >
                                                <i className="fa-solid fa-chevron-right text-xs" />
                                            </button>
                                        </>
                                    )}

                                    {/* Bottom-Centered Floating Countdown Overlay */}
                                    {isAuction && listing.status === 'active' && (listing.end_at || listing.start_at) && (
                                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
                                            <CountdownTimer
                                                endDate={isNotStarted ? listing.start_at : listing.end_at}
                                                overlay
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Thumbnails */}
                                {mediaItems.length > 1 && (
                                    <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-1">
                                        {mediaItems.map((m, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => setActiveMediaIdx(idx)}
                                                className={`relative h-16 w-20 rounded-xl overflow-hidden border shrink-0 bg-gray-100 ${
                                                    idx === activeMediaIdx
                                                        ? 'border-black ring-2 ring-black/25'
                                                        : 'border-gray-200 opacity-75 hover:opacity-100'
                                                }`}
                                            >
                                                {m.type === 'video' ? (
                                                    <>
                                                        <video src={m.src} preload="metadata" muted className="w-full h-full object-cover bg-black" />
                                                        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-xs">
                                                            <i className="fa-solid fa-play" />
                                                        </span>
                                                    </>
                                                ) : (
                                                    <img src={m.src} alt="" className="w-full h-full object-cover" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Right 6 Columns: Title, Owner, Highest Bid / Price, Action */}
                            <div className="lg:col-span-6 space-y-5">
                                {/* Category Tag + Title */}
                                <div>
                                    {listing.category?.name && (
                                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                            {listing.category.name}
                                            {(listing.sub_category?.name || listing.subCategory?.name)
                                                ? ` · ${listing.sub_category?.name || listing.subCategory?.name}`
                                                : ''}
                                        </div>
                                    )}
                                    <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#111827] leading-tight">
                                        {listing.title}
                                    </h1>
                                </div>

                                {/* Owned By Row */}
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <UserAvatar
                                            src={listing.user?.profile_pic}
                                            name={listing.user?.name || 'XpertBuilds Seller'}
                                            sizeClass="h-10 w-10"
                                            textSizeClass="text-sm"
                                        />
                                        <div className="min-w-0">
                                            <div className="text-[11px] text-gray-400 font-medium">Owned By</div>
                                            <div className="text-sm font-bold text-gray-900 truncate">
                                                {listing.user?.name || 'XpertBuilds Seller'}
                                            </div>
                                        </div>
                                    </div>

                                    {!isOwner && (
                                        <button
                                            type="button"
                                            disabled={startingChat}
                                            onClick={handleChatWithSeller}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/60 hover:bg-sky-100 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shrink-0 disabled:opacity-50"
                                        >
                                            <i className="fa-regular fa-comment-dots" />
                                            {startingChat ? 'Opening...' : 'Chat'}
                                        </button>
                                    )}
                                </div>

                                {isAuction ? (
                                    <>
                                        {/* Highest Bid Card */}
                                        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                                    {highestBid > 0 ? 'HIGHEST BID' : 'STARTING BID'}
                                                </span>
                                                <span className="text-xs font-semibold text-gray-500">
                                                    {bids.length} {bids.length === 1 ? 'Bid' : 'Bids'}
                                                </span>
                                            </div>
                                            <div className="text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1">
                                                {formatAmount(highestBid > 0 ? highestBid : listing.minimum_bid)}
                                            </div>
                                        </div>

                                        {/* Winner Banner */}
                                        {isAwarded && (
                                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                                        <i className="fa-solid fa-trophy" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-emerald-900">
                                                            Bid awarded {listing.winner?.name ? `to ${listing.winner.name}` : ''}
                                                        </div>
                                                        <div className="text-xs text-emerald-700">
                                                            Winning Bid: {formatAmount(listing.winning_bid_amount || highestBid)}
                                                        </div>
                                                    </div>
                                                </div>
                                                {currentUser && Number(listing.winner_id) === Number(currentUser.id) && (
                                                    <Link
                                                        href={route('checkout.index', { auction_id: listing.id })}
                                                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-bold text-white transition-colors"
                                                    >
                                                        <i className="fa-solid fa-bag-shopping" />
                                                        Proceed to Checkout
                                                    </Link>
                                                )}
                                            </div>
                                        )}

                                        {/* Bid Input & Full-Width Place Bid Button */}
                                        {canPlaceBid ? (
                                            isOwner ? (
                                                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs font-semibold text-amber-800">
                                                    You cannot bid on your own product.
                                                </div>
                                            ) : (
                                                <form onSubmit={handleOpenBidConfirm} className="space-y-3">
                                                    <input
                                                        type="number"
                                                        min={minAllowedPkr}
                                                        step="1"
                                                        value={bidAmountPkr}
                                                        onChange={(e) => {
                                                            setBidAmountPkr(e.target.value);
                                                            setBidClientError('');
                                                        }}
                                                        placeholder={`Enter amount (min ${minAllowedPkr.toLocaleString()} PKR)`}
                                                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3.5 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-black focus:outline-none"
                                                    />
                                                    {bidClientError && (
                                                        <p className="text-xs text-rose-600 font-medium">{bidClientError}</p>
                                                    )}

                                                    {currentUser ? (
                                                        <button
                                                            type="submit"
                                                            className="w-full rounded-xl bg-[#1A1D24] hover:bg-black py-3.5 text-sm font-bold text-white transition-colors cursor-pointer"
                                                        >
                                                            Place Bid
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={openLoginModal}
                                                            className="w-full rounded-xl bg-[#1A1D24] hover:bg-black py-3.5 text-sm font-bold text-white transition-colors cursor-pointer"
                                                        >
                                                            Sign In to Place Bid
                                                        </button>
                                                    )}

                                                    {/* Quick Increment Pills */}
                                                    <div className="flex flex-wrap gap-2">
                                                        {[500, 1000, 5000, 10000].map((inc) => (
                                                            <button
                                                                key={inc}
                                                                type="button"
                                                                onClick={() =>
                                                                    setBidAmountPkr(
                                                                        String(
                                                                            Math.max(
                                                                                minAllowedPkr,
                                                                                (Number(bidAmountPkr) || minAllowedPkr - 1) + inc
                                                                            )
                                                                        )
                                                                    )
                                                                }
                                                                className="rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700"
                                                            >
                                                                +{inc.toLocaleString()} PKR
                                                            </button>
                                                        ))}
                                                    </div>
                                                </form>
                                            )
                                        ) : !isAwarded && (
                                            <div className="rounded-xl bg-gray-100 p-3.5 text-xs font-semibold text-gray-600 text-center">
                                                {isNotStarted ? 'This auction has not started yet.' : 'Bidding is closed for this auction.'}
                                            </div>
                                        )}

                                        {/* Min Bid & Market Value Row */}
                                        <div className="flex items-center justify-between gap-4 pt-2 border-t border-gray-100 text-xs">
                                            <div>
                                                <span className="text-gray-400 block">Starting Bid</span>
                                                <span className="font-bold text-gray-900 text-sm">
                                                    {formatAmount(listing.minimum_bid)}
                                                </span>
                                            </div>
                                            {listing.market_price > 0 && (
                                                <div className="text-right">
                                                    <span className="text-gray-400 block">Market Value</span>
                                                    <span className="font-bold text-gray-900 text-sm">
                                                        {formatAmount(listing.market_price)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <p className="text-[11px] text-gray-400">
                                            <i className="fa-solid fa-shield-halved mr-1" />
                                            Bids placed in the final 5 minutes extend the auction by 15 minutes.
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        {/* Normal Listing Price Card */}
                                        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 space-y-1">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">PRICE</div>
                                            {effectiveDiscount.hasDiscount ? (
                                                <div className="flex items-baseline gap-2.5">
                                                    <span className="text-2xl sm:text-3xl font-extrabold text-red-600">
                                                        {formatAmount(effectiveDiscount.final)}
                                                    </span>
                                                    <span className="text-sm line-through text-gray-400 font-semibold">
                                                        {formatAmount(effectiveDiscount.original)}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                                                    {formatAmount(effectiveBasePrice)}
                                                </div>
                                            )}
                                            {effectiveStock !== null && effectiveStock !== undefined && (
                                                <div className="text-xs text-gray-500 pt-1">
                                                    Availability:{' '}
                                                    <strong className={effectiveStock > 0 ? 'text-emerald-700' : 'text-rose-600'}>
                                                        {effectiveStock > 0 ? `${effectiveStock} in stock` : 'Out of stock'}
                                                    </strong>
                                                </div>
                                            )}
                                        </div>

                                        {variations.length > 0 && (
                                            <div className="space-y-2">
                                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Select Option
                                                </label>
                                                <div className="flex flex-wrap gap-2">
                                                    {variations.map((v, idx) => (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => setSelectedVarIdx(idx)}
                                                            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                                                                idx === selectedVarIdx
                                                                    ? 'border-black bg-black text-white'
                                                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                                                            }`}
                                                        >
                                                            {v.name} {v.price ? `· ${formatAmount(v.price)}` : ''}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {listing.purchase_mode === 'whatsapp' ? (
                                            <a
                                                href={whatsappHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] py-3.5 text-sm font-bold text-white shadow-xs"
                                            >
                                                <i className="fa-brands fa-whatsapp text-lg" />
                                                Contact XpertBuilds Support
                                            </a>
                                        ) : (
                                            <div className="space-y-3">
                                                {effectiveStock !== null && effectiveStock !== undefined && (
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="font-semibold text-gray-500">Availability</span>
                                                        <span className={`font-bold ${effectiveStock > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                            {effectiveStock > 0 ? `${effectiveStock} in stock` : 'Out of stock'}
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="flex items-center gap-3">
                                                    <div className="inline-flex items-center border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shrink-0">
                                                        <button
                                                            type="button"
                                                            disabled={cartQty <= 1 || cartBusy}
                                                            onClick={() => setCartQty((q) => Math.max(1, q - 1))}
                                                            className="w-10 h-11 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                                                        >
                                                            <i className="fa-solid fa-minus text-xs" />
                                                        </button>
                                                        <span className="w-10 text-center text-sm font-bold text-[#23262F]">
                                                            {cartQty}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            disabled={cartBusy || (effectiveStock !== null && effectiveStock !== undefined && cartQty >= effectiveStock)}
                                                            onClick={() => setCartQty((q) => q + 1)}
                                                            className="w-10 h-11 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                                                        >
                                                            <i className="fa-solid fa-plus text-xs" />
                                                        </button>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        disabled={cartBusy || effectiveStock === 0}
                                                        onClick={() => handleAddToCart(false)}
                                                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#1A1D24] bg-white hover:bg-gray-50 py-3 text-sm font-bold text-[#1A1D24] disabled:opacity-50 cursor-pointer"
                                                    >
                                                        <i className="fa-solid fa-cart-plus" />
                                                        Add to Cart
                                                    </button>
                                                </div>

                                                <button
                                                    type="button"
                                                    disabled={cartBusy || effectiveStock === 0}
                                                    onClick={() => handleAddToCart(true)}
                                                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1D24] hover:bg-black py-3.5 text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
                                                >
                                                    <i className="fa-solid fa-bolt" />
                                                    Buy Now
                                                </button>

                                                {cartNotice && (
                                                    <p className="text-xs font-semibold text-emerald-600 text-center">
                                                        {cartNotice}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 70 / 30 Split: Details & Specs (Left 70%) | Bid History (Right 30%) */}
                    <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
                        <div className={isAuction ? 'lg:col-span-7 space-y-4' : 'lg:col-span-10 space-y-4'}>
                            <AccordionSection title="Key Information" defaultOpen>
                                {listing.description ? (
                                    <div
                                        className="prose prose-sm max-w-none text-gray-700"
                                        dangerouslySetInnerHTML={{ __html: listing.description }}
                                    />
                                ) : (
                                    <p className="text-sm text-gray-400">No description provided.</p>
                                )}
                            </AccordionSection>

                            {features.length > 0 && (
                                <AccordionSection title="Specifications" defaultOpen badge={features.length}>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                        {features.map(([key, val]) => (
                                            <div key={key} className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3">
                                                <div className="text-xs text-gray-500">{formatFieldLabel(key, fieldLabels)}</div>
                                                <div className="text-sm font-semibold text-gray-900 mt-0.5">
                                                    {typeof val === 'boolean' ? (val ? 'Yes' : 'No') : String(val)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </AccordionSection>
                            )}
                        </div>

                        {isAuction && (
                            <div className="lg:col-span-3 rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-extrabold text-gray-900">Bid History</h2>
                                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
                                        {bids.length}
                                    </span>
                                </div>

                                {bids.length === 0 ? (
                                    <p className="text-xs text-gray-400 py-6 text-center">
                                        No bids placed yet. Be the first to bid!
                                    </p>
                                ) : (
                                    <div className="divide-y divide-gray-100 max-h-[186px] overflow-y-auto no-scrollbar">
                                        {bids.map((b) => (
                                            <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <UserAvatar
                                                        src={b.bidder_avatar}
                                                        name={b.bidder_name}
                                                        sizeClass="h-8 w-8"
                                                        textSizeClass="text-xs"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="text-sm font-bold text-gray-900 truncate">
                                                            {b.bidder_name}
                                                        </div>
                                                        <div className="text-[11px] text-gray-400">
                                                            {b.created_at
                                                                ? new Date(b.created_at).toLocaleTimeString([], {
                                                                      hour: '2-digit',
                                                                      minute: '2-digit',
                                                                  })
                                                                : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-sm font-extrabold text-emerald-600 shrink-0">
                                                    {formatAmount(b.bid_amount)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Related Listings */}
                    {related.length > 0 && (
                        <HomeListingSection
                            id="related-listings"
                            title="Related Listings"
                            items={related}
                            viewAllUrl={
                                listing.category?.slug
                                    ? route('marketplace.index', listing.category.slug)
                                    : route('marketplace.index')
                            }
                            embedded
                        />
                    )}
                </div>
            </div>

            {/* Confirm Bid Modal */}
            {confirmBidOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
                    onClick={() => !bidding && setConfirmBidOpen(false)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white border border-gray-100 shadow-2xl p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-bold text-gray-900">Confirm Your Bid</h3>
                        <p className="text-sm text-gray-600">
                            You are placing a bid of <strong className="text-gray-900">{Number(bidAmountPkr).toLocaleString()} PKR</strong> on{' '}
                            <strong className="text-gray-900">{listing.title}</strong>.
                        </p>
                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                disabled={bidding}
                                onClick={() => setConfirmBidOpen(false)}
                                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={bidding}
                                onClick={submitBid}
                                className="rounded-xl bg-[#1A1D24] hover:bg-black px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
                            >
                                {bidding ? 'Placing Bid...' : 'Confirm Bid'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Direct Checkout Notice Modal */}
            {checkoutInfoOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
                    onClick={() => setCheckoutInfoOpen(false)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white border border-gray-100 shadow-2xl p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-bold text-gray-900">Direct Checkout Coming Soon</h3>
                        <p className="text-sm text-gray-600">
                            Online checkout is being rolled out next. You can contact XpertBuilds Support on WhatsApp right now to complete this purchase.
                        </p>
                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setCheckoutInfoOpen(false)}
                                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                Close
                            </button>
                            <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] px-4 py-2 text-sm font-bold text-white"
                            >
                                WhatsApp Support
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {/* Full-Screen Media Lightbox */}
            {lightboxOpen && mediaItems.length > 0 && (
                <div
                    className="fixed inset-0 z-[100] bg-black/95 flex flex-col justify-between p-4 sm:p-6"
                    onClick={() => setLightboxOpen(false)}
                >
                    {/* Top Bar */}
                    <div
                        className="flex items-center justify-between text-white"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span className="text-xs sm:text-sm font-semibold text-white/80">
                            {activeMediaIdx + 1} / {mediaItems.length}
                        </span>
                        <button
                            type="button"
                            onClick={() => setLightboxOpen(false)}
                            aria-label="Close full screen"
                            className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                        >
                            <i className="fa-solid fa-xmark text-lg" />
                        </button>
                    </div>

                    {/* Main Media */}
                    <div
                        className="relative flex-1 flex items-center justify-center min-h-0 my-3"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {mediaItems.length > 1 && (
                            <button
                                type="button"
                                onClick={prevMedia}
                                aria-label="Previous media"
                                className="absolute left-1 sm:left-4 z-10 h-11 w-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                            >
                                <i className="fa-solid fa-chevron-left text-sm" />
                            </button>
                        )}

                        {activeMedia?.type === 'video' ? (
                            <video
                                key={activeMedia.src}
                                src={activeMedia.src}
                                controls
                                autoPlay
                                playsInline
                                className="max-h-[75vh] max-w-[92vw] rounded-xl object-contain bg-black"
                            />
                        ) : (
                            <img
                                src={activeMedia?.src}
                                alt={listing.title}
                                className="max-h-[75vh] max-w-[92vw] rounded-xl object-contain select-none"
                            />
                        )}

                        {mediaItems.length > 1 && (
                            <button
                                type="button"
                                onClick={nextMedia}
                                aria-label="Next media"
                                className="absolute right-1 sm:right-4 z-10 h-11 w-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                            >
                                <i className="fa-solid fa-chevron-right text-sm" />
                            </button>
                        )}
                    </div>

                    {/* Scrollable Thumbnails */}
                    {mediaItems.length > 1 && (
                        <div
                            className="flex items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar pb-1"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {mediaItems.map((m, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setActiveMediaIdx(idx)}
                                    className={`relative h-14 w-18 sm:h-16 sm:w-20 rounded-xl overflow-hidden border-2 shrink-0 bg-black transition-all ${
                                        idx === activeMediaIdx
                                            ? 'border-[#43ACE9] opacity-100 scale-105'
                                            : 'border-white/20 opacity-60 hover:opacity-100'
                                    }`}
                                >
                                    {m.type === 'video' ? (
                                        <>
                                            <video src={m.src} preload="metadata" muted className="w-full h-full object-cover" />
                                            <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white text-xs">
                                                <i className="fa-solid fa-play" />
                                            </span>
                                        </>
                                    ) : (
                                        <img src={m.src} alt="" className="w-full h-full object-cover" />
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </AppLayout>
    );
}
