import React from 'react';
import { router } from '@inertiajs/react';

const PACKAGES = [
    {
        id: 'standard',
        name: 'Standard',
        days: 7,
        originalPrice: '500 PKR',
        badge: '7 Days',
        description: 'Boost your listing visibility across Home & Marketplace for 7 days.',
        popular: false,
    },
    {
        id: 'value',
        name: 'Value',
        days: 15,
        originalPrice: '1,000 PKR',
        badge: '15 Days',
        description: 'Extended featured placement with priority exposure for 15 days.',
        popular: true,
    },
    {
        id: 'premium',
        name: 'Premium',
        days: 30,
        originalPrice: '2,000 PKR',
        badge: '30 Days',
        description: 'Maximum 30-day featured spotlight for top buyer inquiries & bids.',
        popular: false,
    },
];

export default function PromoteListingModal({ open, listing, onClose }) {
    if (!open || !listing) return null;

    const handleSelect = (days) => {
        onClose();
        router.visit(
            route('checkout.index', {
                direct: 'featured',
                listing_id: listing.id,
                duration: days,
            })
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-3xl rounded-3xl bg-white border border-gray-100 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 mb-1">
                            <i className="fa-solid fa-star text-[10px]" />
                            Limited-Time Free Promotion
                        </span>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[#23262F] truncate">
                            Feature &ldquo;{listing.title}&rdquo;
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 w-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 shrink-0 cursor-pointer"
                        aria-label="Close modal"
                    >
                        <i className="fa-solid fa-xmark" />
                    </button>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {PACKAGES.map((pkg) => (
                        <div
                            key={pkg.id}
                            className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                                pkg.popular
                                    ? 'border-[#3B82F6] bg-blue-50/30 shadow-sm'
                                    : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <span className="text-base font-extrabold text-[#23262F]">
                                        {pkg.name}
                                    </span>
                                    <span className="rounded-full bg-[#23262F] px-2.5 py-0.5 text-[11px] font-bold text-white">
                                        {pkg.badge}
                                    </span>
                                </div>

                                <div className="flex items-baseline gap-2 mb-3">
                                    <span className="text-2xl font-extrabold text-emerald-600">
                                        FREE
                                    </span>
                                    <span className="text-xs font-semibold text-gray-400 line-through">
                                        {pkg.originalPrice}
                                    </span>
                                </div>

                                <p className="text-xs text-[#777E90] leading-relaxed mb-5">
                                    {pkg.description}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => handleSelect(pkg.days)}
                                className="w-full py-2.5 rounded-xl bg-[#23262F] hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
                            >
                                Buy Free ({pkg.days} Days)
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

