import React, { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';

const FALLBACK_ICON_MAP = {
    'real-estate-property-auction': 'fa-building',
    'home-renovation': 'fa-paint-roller',
    'home-builder': 'fa-helmet-safety',
};

const assetSrc = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `${path.startsWith('/') ? '' : '/'}${path}`;
};

function CategoryBox({ cat }) {
    const media = cat.icon || cat.image;
    const hasIcon = Boolean(cat.icon);
    const [imgFailed, setImgFailed] = useState(false);
    const src = assetSrc(media);
    const fallbackIcon = FALLBACK_ICON_MAP[cat.slug] || 'fa-layer-group';

    return (
        <Link
            href={route('marketplace.index', cat.slug)}
            className="group flex flex-col items-center text-center w-[104px] sm:w-[124px] md:w-[136px] py-1 focus:outline-none"
        >
            <div
                className={`w-[84px] h-[84px] md:w-[104px] md:h-[104px] aspect-square rounded-[24px] md:rounded-[28px] bg-white flex items-center justify-center mb-2.5 overflow-hidden border transition-all duration-200 shadow-[0_10px_24px_rgba(15,23,42,0.05)] group-hover:-translate-y-[3px] group-hover:scale-[1.02] group-hover:border-[#43ACE9]/55 group-hover:shadow-[0_14px_30px_rgba(67,172,233,0.18)] ${
                    hasIcon
                        ? 'border-[#43ACE9]/30 p-[17px] md:p-[22px]'
                        : 'border-[#43ACE9]/20'
                }`}
            >
                {src && !imgFailed ? (
                    <img
                        src={src}
                        alt={cat.name}
                        width={104}
                        height={104}
                        loading="lazy"
                        onError={() => setImgFailed(true)}
                        className={
                            hasIcon
                                ? 'w-full h-full object-contain mix-blend-multiply'
                                : 'w-full h-full object-cover rounded-xl'
                        }
                    />
                ) : (
                    <i className={`fa-solid ${fallbackIcon} text-2xl md:text-3xl text-[#43ACE9]`} />
                )}
            </div>

            <div className="w-full max-w-[112px] md:max-w-[132px] min-h-[38px] flex items-start justify-center">
                <h3 className="font-bold text-[13px] md:text-[14px] text-[#092f36] group-hover:text-[#1d9ed8] leading-[1.25] capitalize line-clamp-2 transition-colors">
                    {cat.name}
                </h3>
            </div>
        </Link>
    );
}

export default function BrowseCategoriesSlider() {
    const { navCategories = [] } = usePage().props;
    const displayCategories = navCategories.slice(0, 3);

    if (!displayCategories.length) return null;

    return (
        <section id="browse-categories" className="bg-[#F7F8F9] py-5 sm:py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between gap-3 mb-5">
                    <h2 className="text-xl sm:text-[26px] font-extrabold text-[#1D2433] tracking-tight">
                        Categories
                    </h2>

                    <Link
                        href={route('marketplace.index')}
                        className="shrink-0 inline-flex items-center justify-center rounded-xl bg-white border border-gray-200/80 px-4 py-2 text-xs sm:text-sm font-bold text-[#1D2433] shadow-xs hover:border-[#43ACE9]/50 hover:text-[#1d9ed8] transition-all"
                    >
                        View All
                    </Link>
                </div>

                <div className="flex items-start justify-start sm:justify-start gap-4 sm:gap-7 md:gap-9 overflow-x-auto no-scrollbar pb-1">
                    {displayCategories.map((cat) => (
                        <CategoryBox key={cat.id} cat={cat} />
                    ))}
                </div>
            </div>
        </section>
    );
}

