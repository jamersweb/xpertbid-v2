import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import UserAvatar from '@/Components/UserAvatar';
import CountdownTimer from '@/Components/CountdownTimer';
import FavoriteToggleButton from '@/Components/FavoriteToggleButton';

const resolveMediaUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
        return path;
    }
    return `/storage/${path}`;
};

const computeDiscounted = (basePrice, discountType, discountValue) => {
    const base = Number(basePrice || 0);
    const val = Number(discountValue || 0);
    if (!base || !discountType || val <= 0) {
        return { hasDiscount: false, finalPrice: base };
    }
    if (discountType === 'percent') {
        const off = Math.min(100, Math.max(0, val));
        return {
            hasDiscount: off > 0,
            finalPrice: Math.max(0, base * (1 - off / 100)),
        };
    }
    if (discountType === 'flat') {
        return {
            hasDiscount: val > 0,
            finalPrice: Math.max(0, base - val),
        };
    }
    return { hasDiscount: false, finalPrice: base };
};

export default function MarketplaceCard({ item }) {
    const { currencies = [] } = usePage().props;
    const [currency, setCurrency] = useState('PKR');

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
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

    const images = Array.isArray(item.images) ? item.images : [];
    const videos = Array.isArray(item.videos) ? item.videos : [];
    const firstImage = images.length > 0 ? resolveMediaUrl(images[0]) : '';
    const firstVideo = !firstImage && videos.length > 0 ? resolveMediaUrl(videos[0]) : '';

    const isAuction = item.list_type === 'auction';
    const highestBid = Number(item.bids_max_bid_amount || 0);
    const auctionPrice = highestBid > 0 ? highestBid : Number(item.minimum_bid || item.price || 0);
    const { hasDiscount, finalPrice } = computeDiscounted(item.price, item.discount_type, item.discount_value);

    const productUrl = `/product/${item.slug || item.id}`;

    return (
        <div className="w-full rounded-2xl bg-white p-3.5 shadow-[0_2px_16px_rgba(15,23,42,0.05)] border border-[#ECEFF2] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] transition-shadow flex flex-col">
            {/* Media Box */}
            <div className="relative h-48 rounded-xl overflow-hidden bg-slate-100 mb-3 group">
                <Link href={productUrl} className="block w-full h-full">
                    {firstImage ? (
                        <img
                            src={firstImage}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            loading="lazy"
                        />
                    ) : firstVideo ? (
                        <video
                            src={firstVideo}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <img
                            src="/assets/images/newwban1.webp"
                            alt={item.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                        />
                    )}
                </Link>

                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 pointer-events-none">
                    {item.is_featured && (
                        <span className="rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                            Featured
                        </span>
                    )}
                    {isAuction && (
                        <span className="rounded-full bg-black/70 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            {item.bids_count || 0} {Number(item.bids_count) === 1 ? 'Bid' : 'Bids'}
                        </span>
                    )}
                </div>

                <div className="absolute top-2.5 right-2.5 z-10">
                    <FavoriteToggleButton listingId={item.id} />
                </div>

                {isAuction && item.end_at && (
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none">
                        <CountdownTimer endDate={item.end_at} cardOverlay />
                    </div>
                )}
            </div>

            {/* Owner Row */}
            <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                    <UserAvatar
                        src={item.user?.profile_pic ? resolveMediaUrl(item.user.profile_pic) : null}
                        name={item.user?.name || 'Seller'}
                        sizeClass="h-6 w-6"
                        textSizeClass="text-[10px]"
                    />
                    <span className="text-xs font-medium text-slate-600 truncate">
                        {item.user?.name || 'XpertBuilds Seller'}
                    </span>
                </div>
                {item.category?.name && (
                    <span className="text-[11px] font-medium text-slate-400 truncate max-w-[120px]">
                        {item.category.name}
                    </span>
                )}
            </div>

            {/* Title */}
            <Link href={productUrl} className="block mb-3">
                <h3 className="text-[15px] font-extrabold text-[#1D2433] uppercase tracking-tight line-clamp-1 hover:text-[#43ACE9] transition-colors">
                    {item.title}
                </h3>
            </Link>

            {/* Price & CTA Row */}
            <div className="mt-auto flex items-end justify-between gap-2 pt-1">
                <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500 mb-0.5">
                        {isAuction ? (highestBid > 0 ? 'Current Bid' : 'Starting Bid') : 'Price'}
                    </div>
                    {isAuction ? (
                        <div className="text-[15px] font-bold text-[#23262F] truncate">
                            {formatAmount(auctionPrice)}
                        </div>
                    ) : hasDiscount ? (
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-[15px] font-bold text-[#23262F]">
                                {formatAmount(finalPrice)}
                            </span>
                            <span className="text-xs text-slate-400 line-through">
                                {formatAmount(item.price)}
                            </span>
                        </div>
                    ) : (
                        <div className="text-[15px] font-bold text-[#23262F] truncate">
                            {formatAmount(item.price)}
                        </div>
                    )}
                </div>

                <Link
                    href={productUrl}
                    className="rounded-xl bg-[#23262F] hover:bg-black text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                    {isAuction ? 'Bid Now' : 'Buy Now'}
                </Link>
            </div>
        </div>
    );
}

