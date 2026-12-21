import React, { useEffect, useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import MarketplaceSidebar from '@/Components/Marketplace/MarketplaceSidebar';
import MarketplaceCard from '@/Components/Marketplace/MarketplaceCard';

const MARKETPLACE_BANNERS = [
    {
        image: '/assets/images/mark_desktop_banners/ban1.png',
        mobileImage: '/assets/images/mark_mobile_banners/ban1.png',
        alt: 'Marketplace Banner 1',
    },
    {
        image: '/assets/images/mark_desktop_banners/ban2.png',
        mobileImage: '/assets/images/mark_mobile_banners/ban2.png',
        alt: 'Marketplace Banner 2',
    },
    {
        image: '/assets/images/mark_desktop_banners/ban3.png',
        mobileImage: '/assets/images/mark_mobile_banners/ban3.png',
        alt: 'Marketplace Banner 3',
    },
];

const getInitialDynamicFilters = (filters = {}) => {
    const initial = {};
    Object.entries(filters || {}).forEach(([key, value]) => {
        if (!String(key).startsWith('df_')) return;
        if (Array.isArray(value)) {
            initial[key] = value.map((item) => String(item));
            return;
        }
        if (value === null || value === undefined || value === '') return;
        const text = String(value);
        initial[key] = text.includes(',') ? text.split(',').map((item) => item.trim()).filter(Boolean) : text;
    });
    return initial;
};

const sanitizeSeoHtml = (html) => {
    if (typeof html !== 'string' || html.trim() === '') return '';
    return html
        .replace(/<li\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>|<span\b[^>]*>\s*<\/span>)*<\/li>/gi, '')
        .replace(/<p\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>|<span\b[^>]*>\s*<\/span>)*<\/p>/gi, '')
        .replace(/<ul\b([^>]*)>\s*<\/ul>/gi, '<ul$1></ul>')
        .replace(/<ol\b([^>]*)>\s*<\/ol>/gi, '<ol$1></ol>');
};

export default function Index({
    products = { data: [], total: 0, next_page_url: null, current_page: 1 },
    categories = [],
    currentCategory = null,
    currentTopCategory = null,
    subcategoryTabs = [],
    currentSubcategory = null,
    childCategoryTabs = [],
    dynamicFields = [],
    filters = {},
    currentType: serverCurrentType = 'auction',
}) {
    const [activeBanner, setActiveBanner] = useState(0);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const [priceMin, setPriceMin] = useState(filters?.priceMin ? String(filters.priceMin) : '');
    const [priceMax, setPriceMax] = useState(filters?.priceMax ? String(filters.priceMax) : '');
    const [endingWithin, setEndingWithin] = useState(filters?.ending_within ? String(filters.ending_within) : '');
    const [bidStatus, setBidStatus] = useState(filters?.bid_status ? String(filters.bid_status) : '');
    const [sortBy, setSortBy] = useState(filters?.sort ? String(filters.sort) : 'featured');
    const [dynamicFilterValues, setDynamicFilterValues] = useState(() => getInitialDynamicFilters(filters));

    const [gridProducts, setGridProducts] = useState(products?.data || []);
    const [nextPageUrl, setNextPageUrl] = useState(products?.next_page_url || null);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const currentType = serverCurrentType || filters?.type || 'auction';

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveBanner((prev) => (prev + 1) % MARKETPLACE_BANNERS.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        setPriceMin(filters?.priceMin ? String(filters.priceMin) : '');
        setPriceMax(filters?.priceMax ? String(filters.priceMax) : '');
        setEndingWithin(filters?.ending_within ? String(filters.ending_within) : '');
        setBidStatus(filters?.bid_status ? String(filters.bid_status) : '');
        setSortBy(filters?.sort ? String(filters.sort) : 'featured');
        setDynamicFilterValues(getInitialDynamicFilters(filters));
    }, [filters]);

    useEffect(() => {
        const nextItems = products?.data || [];
        if ((products?.current_page || 1) <= 1) {
            setGridProducts(nextItems);
        } else {
            setGridProducts((prev) => {
                const seen = new Set(prev.map((item) => item.id));
                const appended = nextItems.filter((item) => !seen.has(item.id));
                return [...prev, ...appended];
            });
        }
        setNextPageUrl(products?.next_page_url || null);
        setIsLoadingMore(false);
    }, [products]);

    const typeSlugMap = {
        auction: 'auctions',
        normal: 'normal-products',
    };

    const marketplaceUrl = (type = currentType, slug = currentCategory?.slug) => {
        if (slug) {
            return `/marketplace/${slug}/${typeSlugMap[type] || 'auctions'}`;
        }
        return '/marketplace';
    };

    const cleanFilters = (nextFilters = filters, { stripDynamic = false } = {}) => {
        const cleaned = { ...nextFilters };
        delete cleaned.type;
        delete cleaned.category;
        delete cleaned.page;
        if (stripDynamic) {
            Object.keys(cleaned).forEach((key) => {
                if (key.startsWith('df_')) delete cleaned[key];
            });
        }
        return cleaned;
    };

    const marketplaceQuery = (type = currentType, extra = {}, baseFilters = filters, options = {}) => {
        const cleaned = cleanFilters(baseFilters, options);
        if (!currentCategory?.slug && !options.hasTargetSlug) {
            cleaned.type = type === 'normal' ? 'normal' : 'auction';
        }
        return { ...cleaned, ...extra };
    };

    const handleTabChange = (type) => {
        const nextFilters = { ...filters };
        if (type === 'normal') {
            delete nextFilters.ending_within;
            delete nextFilters.bid_status;
            if (nextFilters.sort === 'ending_soon') {
                delete nextFilters.sort;
            }
        }
        router.get(marketplaceUrl(type), marketplaceQuery(type, {}, nextFilters), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleSortChange = (nextSort) => {
        setSortBy(nextSort);
        const nextFilters = { ...filters, page: 1 };
        if (nextSort && nextSort !== 'featured') {
            nextFilters.sort = nextSort;
        } else {
            delete nextFilters.sort;
        }
        router.get(marketplaceUrl(), marketplaceQuery(currentType, {}, nextFilters), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleSelectCategory = (matchedCategory) => {
        const slug = matchedCategory?.slug;
        const nextQuery = cleanFilters(filters, { stripDynamic: true });
        router.get(marketplaceUrl(currentType, slug), nextQuery, {
            preserveState: true,
            preserveScroll: false,
        });
    };

    const handleSelectAllCategories = () => {
        const nextQuery = marketplaceQuery(currentType, {}, filters, { stripDynamic: true, hasTargetSlug: false });
        nextQuery.type = currentType === 'normal' ? 'normal' : 'auction';
        router.get('/marketplace', nextQuery, {
            preserveState: true,
            preserveScroll: false,
        });
    };

    const applyFilters = () => {
        const nextFilters = { ...filters, page: 1 };

        if (String(priceMin).trim() !== '') nextFilters.priceMin = String(priceMin).trim();
        else delete nextFilters.priceMin;

        if (String(priceMax).trim() !== '') nextFilters.priceMax = String(priceMax).trim();
        else delete nextFilters.priceMax;

        if (currentType === 'auction' && endingWithin) nextFilters.ending_within = endingWithin;
        else delete nextFilters.ending_within;

        if (currentType === 'auction' && bidStatus) nextFilters.bid_status = bidStatus;
        else delete nextFilters.bid_status;

        dynamicFields.forEach((field) => {
            const key = `df_${field.id}`;
            const value = dynamicFilterValues[key];
            if (Array.isArray(value)) {
                if (value.length > 0) nextFilters[key] = value.join(',');
                else delete nextFilters[key];
                return;
            }
            if (value !== undefined && value !== null && String(value).trim() !== '') {
                nextFilters[key] = value;
            } else {
                delete nextFilters[key];
            }
        });

        router.get(marketplaceUrl(), marketplaceQuery(currentType, {}, nextFilters), {
            preserveState: true,
            preserveScroll: true,
        });
        setIsMobileSidebarOpen(false);
    };

    const clearFilters = (includeSearch = false) => {
        setPriceMin('');
        setPriceMax('');
        setEndingWithin('');
        setBidStatus('');
        setDynamicFilterValues({});

        const nextFilters = { ...filters };
        delete nextFilters.priceMin;
        delete nextFilters.priceMax;
        delete nextFilters.ending_within;
        delete nextFilters.bid_status;
        delete nextFilters.page;
        if (includeSearch) delete nextFilters.search;

        Object.keys(nextFilters).forEach((key) => {
            if (key.startsWith('df_')) delete nextFilters[key];
        });

        router.get(marketplaceUrl(), marketplaceQuery(currentType, {}, nextFilters), {
            preserveState: true,
            preserveScroll: true,
        });
        setIsMobileSidebarOpen(false);
    };

    const removeSingleFilter = (keysToRemove) => {
        const nextFilters = { ...filters };
        keysToRemove.forEach((key) => delete nextFilters[key]);
        delete nextFilters.page;

        router.get(marketplaceUrl(), marketplaceQuery(currentType, {}, nextFilters), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleCheckboxDynamicChange = (fieldId, optionValue, checked) => {
        const key = `df_${fieldId}`;
        setDynamicFilterValues((prev) => {
            const existing = Array.isArray(prev[key])
                ? prev[key]
                : prev[key]
                    ? [String(prev[key])]
                    : [];
            const updated = checked
                ? Array.from(new Set([...existing, optionValue]))
                : existing.filter((item) => item !== optionValue);
            return { ...prev, [key]: updated };
        });
    };

    const loadMoreProducts = () => {
        if (!nextPageUrl || isLoadingMore) return;
        setIsLoadingMore(true);
        router.get(nextPageUrl, {}, {
            preserveState: true,
            preserveScroll: true,
            only: ['products'],
            onFinish: () => setIsLoadingMore(false),
        });
    };

    const activeFilterChips = useMemo(() => {
        const chips = [];
        if (filters?.search) {
            chips.push({
                key: 'search',
                label: `Search: "${filters.search}"`,
                onRemove: () => removeSingleFilter(['search']),
            });
        }
        if (filters?.priceMin || filters?.priceMax) {
            const minLabel = filters?.priceMin || '0';
            const maxLabel = filters?.priceMax || 'Any';
            chips.push({
                key: 'price',
                label: `Price: ${minLabel} - ${maxLabel}`,
                onRemove: () => removeSingleFilter(['priceMin', 'priceMax']),
            });
        }
        if (currentType === 'auction' && filters?.ending_within) {
            const endingLabels = { '24h': '24 Hours', '3d': '3 Days', '7d': '7 Days' };
            chips.push({
                key: 'ending_within',
                label: `Ending: ${endingLabels[filters.ending_within] || filters.ending_within}`,
                onRemove: () => removeSingleFilter(['ending_within']),
            });
        }
        if (currentType === 'auction' && filters?.bid_status) {
            const bidLabels = { has_bids: 'Has Bids', no_bids: 'No Bids Yet' };
            chips.push({
                key: 'bid_status',
                label: `Bids: ${bidLabels[filters.bid_status] || filters.bid_status}`,
                onRemove: () => removeSingleFilter(['bid_status']),
            });
        }
        Object.entries(filters || {}).forEach(([key, value]) => {
            if (!key.startsWith('df_') || value === null || value === undefined || String(value).trim() === '') return;
            const fieldId = Number(key.replace('df_', ''));
            const matched = dynamicFields.find((f) => Number(f.id) === fieldId);
            const label = matched?.label || matched?.field_name || 'Filter';
            chips.push({
                key,
                label: `${label}: ${value}`,
                onRemove: () => removeSingleFilter([key]),
            });
        });
        return chips;
    }, [filters, dynamicFields]);

    const sidebarFilterCount = useMemo(
        () => activeFilterChips.filter((c) => c.key !== 'search').length,
        [activeFilterChips]
    );

    const totalProductsCount = products?.total ?? gridProducts.length;

    const breadcrumbItems = useMemo(() => {
        const list = [
            {
                label: 'Marketplace',
                onClick: handleSelectAllCategories,
                active: !currentCategory && !currentTopCategory,
            },
        ];
        if (currentTopCategory) {
            list.push({
                label: currentTopCategory.name,
                onClick: () => handleSelectCategory(currentTopCategory),
                active: currentCategory?.slug === currentTopCategory.slug,
            });
        }
        if (currentSubcategory && currentSubcategory.slug !== currentTopCategory?.slug) {
            list.push({
                label: currentSubcategory.name,
                onClick: () => handleSelectCategory(currentSubcategory),
                active: currentCategory?.slug === currentSubcategory.slug,
            });
        }
        if (
            currentCategory &&
            currentCategory.slug !== currentTopCategory?.slug &&
            currentCategory.slug !== currentSubcategory?.slug
        ) {
            list.push({
                label: currentCategory.name,
                onClick: () => handleSelectCategory(currentCategory),
                active: true,
            });
        }
        return list;
    }, [currentCategory, currentTopCategory, currentSubcategory]);

    const seoShortContent = sanitizeSeoHtml(currentCategory?.seo_short_content);
    const seoContent = sanitizeSeoHtml(currentCategory?.seo_content);
    const pageTitle = currentCategory?.meta_title || currentCategory?.name || 'Marketplace';

    const tabs = [
        { key: 'auction', label: 'Auction', mobileLabel: 'Auction' },
        { key: 'normal', label: 'Normal Products', mobileLabel: 'Normal' },
    ];

    return (
        <AppLayout title={pageTitle}>
            <Head>
                <title>{`${pageTitle} | XpertBuilds`}</title>
                {currentCategory?.meta_description && (
                    <meta name="description" content={currentCategory.meta_description} />
                )}
            </Head>

            <div className="bg-[#F7F8F9] min-h-screen pb-12 pt-4">
                {/* Marketplace Slide Banners (from renovation-frontend) */}
                <section className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 mb-6">
                    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-sm border border-[#ECEFF2] bg-white">
                        <div className="relative w-full">
                            {MARKETPLACE_BANNERS.map((slide, idx) => (
                                <div
                                    key={slide.image}
                                    className={`${idx === activeBanner ? 'block' : 'hidden'}`}
                                >
                                    <picture>
                                        <source media="(max-width: 767px)" srcSet={slide.mobileImage} />
                                        <img
                                            src={slide.image}
                                            alt={slide.alt}
                                            className="w-full h-auto block object-cover"
                                        />
                                    </picture>
                                </div>
                            ))}
                        </div>

                        {/* Prev / Next Arrows */}
                        <button
                            type="button"
                            onClick={() =>
                                setActiveBanner((prev) => (prev - 1 + MARKETPLACE_BANNERS.length) % MARKETPLACE_BANNERS.length)
                            }
                            aria-label="Previous banner"
                            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#23262F] shadow-md hover:bg-white cursor-pointer"
                        >
                            <i className="fa-solid fa-chevron-left text-xs" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveBanner((prev) => (prev + 1) % MARKETPLACE_BANNERS.length)}
                            aria-label="Next banner"
                            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#23262F] shadow-md hover:bg-white cursor-pointer"
                        >
                            <i className="fa-solid fa-chevron-right text-xs" />
                        </button>

                        {/* Dots */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                            {MARKETPLACE_BANNERS.map((slide, idx) => (
                                <button
                                    key={slide.image}
                                    type="button"
                                    onClick={() => setActiveBanner(idx)}
                                    aria-label={`Banner ${idx + 1}`}
                                    className={`h-2 rounded-full transition-all cursor-pointer ${
                                        idx === activeBanner ? 'w-6 bg-white' : 'w-2 bg-white/50'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* Two-Column Sidebar + Main Workspace */}
                <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start">
                        <MarketplaceSidebar
                            isOpen={isMobileSidebarOpen}
                            onClose={() => setIsMobileSidebarOpen(false)}
                            categories={categories}
                            currentCategory={currentCategory}
                            currentTopCategory={currentTopCategory}
                            currentSubcategory={currentSubcategory}
                            subcategoryTabs={subcategoryTabs}
                            childCategoryTabs={childCategoryTabs}
                            onSelectAllCategories={handleSelectAllCategories}
                            onSelectCategory={handleSelectCategory}
                            currentType={currentType}
                            endingWithin={endingWithin}
                            onChangeEndingWithin={setEndingWithin}
                            bidStatus={bidStatus}
                            onChangeBidStatus={setBidStatus}
                            priceMin={priceMin}
                            onChangePriceMin={setPriceMin}
                            priceMax={priceMax}
                            onChangePriceMax={setPriceMax}
                            dynamicFields={dynamicFields}
                            dynamicFilterValues={dynamicFilterValues}
                            onChangeDynamicValue={(key, val) =>
                                setDynamicFilterValues((prev) => ({ ...prev, [key]: val }))
                            }
                            onChangeCheckboxDynamic={handleCheckboxDynamicChange}
                            onApplyFilters={applyFilters}
                            onClearFilters={() => clearFilters(false)}
                            activeFilterCount={sidebarFilterCount}
                        />

                        <div className="min-w-0">
                            {/* Workspace Toolbar */}
                            <div className="rounded-[20px] bg-white border border-[#ECEFF2] shadow-[0_8px_28px_rgba(15,23,42,0.04)] p-4 sm:p-5 mb-5">
                                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                    <div>
                                        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-1.5" aria-label="Breadcrumb">
                                            {breadcrumbItems.map((crumb, idx) => (
                                                <React.Fragment key={`${crumb.label}-${idx}`}>
                                                    {idx > 0 && <span className="text-slate-300">/</span>}
                                                    {crumb.active ? (
                                                        <span className="font-semibold text-[#23262F]">{crumb.label}</span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={crumb.onClick}
                                                            className="hover:text-[#43ACE9] hover:underline cursor-pointer"
                                                        >
                                                            {crumb.label}
                                                        </button>
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </nav>

                                        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5">
                                            <h1 className="text-lg sm:text-2xl font-extrabold text-[#23262F] tracking-tight">
                                                {currentCategory?.name || currentTopCategory?.name || 'All Marketplace'}
                                            </h1>
                                            <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-3 py-0.5 text-xs font-semibold text-[#475569] shrink-0">
                                                {totalProductsCount} {totalProductsCount === 1 ? 'listing' : 'listings'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full md:w-auto">
                                        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                                            <button
                                                type="button"
                                                onClick={() => setIsMobileSidebarOpen(true)}
                                                className="lg:hidden inline-flex w-full sm:w-auto items-center justify-center gap-1.5 h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#23262F] shadow-xs cursor-pointer"
                                            >
                                                <i className="fa-solid fa-sliders text-[#43ACE9]" aria-hidden="true" />
                                                <span className="truncate">Filters</span>
                                                {sidebarFilterCount > 0 && (
                                                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#43ACE9] px-1 text-[10px] font-bold text-white">
                                                        {sidebarFilterCount}
                                                    </span>
                                                )}
                                            </button>

                                            {/* Sort By Dropdown */}
                                            <select
                                                value={sortBy}
                                                onChange={(e) => handleSortChange(e.target.value)}
                                                aria-label="Sort listings"
                                                className="w-full sm:w-auto h-[38px] rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none cursor-pointer truncate"
                                            >
                                                <option value="featured">Sort: Featured</option>
                                                <option value="price_low">Price: Low to High</option>
                                                <option value="price_high">Price: High to Low</option>
                                                <option value="most_viewed">Most Viewed</option>
                                                {currentType === 'auction' && (
                                                    <option value="ending_soon">Ending Soon</option>
                                                )}
                                            </select>
                                        </div>

                                        {/* Type Tabs: Auction & Normal Products */}
                                        <div
                                            className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-xl bg-[#F1F5F9] p-1 gap-1"
                                            role="tablist"
                                            aria-label="Listing types"
                                        >
                                            {tabs.map((tab) => {
                                                const isActive = currentType === tab.key;
                                                return (
                                                    <button
                                                        key={tab.key}
                                                        type="button"
                                                        role="tab"
                                                        aria-selected={isActive}
                                                        onClick={() => handleTabChange(tab.key)}
                                                        className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                                            isActive
                                                                ? 'bg-[#23262F] text-white shadow-xs'
                                                                : 'text-[#475569] hover:text-[#23262F]'
                                                        }`}
                                                    >
                                                        <span className="hidden sm:inline">{tab.label}</span>
                                                        <span className="sm:hidden">{tab.mobileLabel}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Active Filter Chips */}
                                {activeFilterChips.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3.5 border-t border-[#EEF2F6]">
                                        {activeFilterChips.map((chip) => (
                                            <button
                                                key={chip.key}
                                                type="button"
                                                onClick={chip.onRemove}
                                                title="Remove filter"
                                                className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF7FD] border border-[#43ACE9]/30 px-3 py-1 text-xs font-semibold text-[#23262F] hover:bg-[#E0F2FE] cursor-pointer"
                                            >
                                                <span>{chip.label}</span>
                                                <i className="fa-solid fa-xmark text-[10px] text-slate-500" aria-hidden="true" />
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            onClick={() => clearFilters(true)}
                                            className="text-xs font-bold text-[#43ACE9] hover:underline ml-1 cursor-pointer"
                                        >
                                            Clear All
                                        </button>
                                    </div>
                                )}
                            </div>

                            {seoShortContent && (
                                <div
                                    className="rounded-2xl bg-white border border-[#ECEFF2] p-5 mb-5 prose prose-sm max-w-none text-slate-700"
                                    dangerouslySetInnerHTML={{ __html: seoShortContent }}
                                />
                            )}

                            {/* Product Grid */}
                            {gridProducts.length === 0 ? (
                                <div className="text-center py-14 bg-white rounded-2xl shadow-xs border border-[#ECEFF2] px-4">
                                    <div className="mb-3 flex justify-center">
                                        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                            <path
                                                d="M3 8.5L12 3L21 8.5M3 8.5V15.5L12 21M3 8.5L12 14M21 8.5V15.5L12 21M21 8.5L12 14M12 14V21"
                                                stroke="#94A3B8"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-bold text-[#23262F] mb-1">No Products Found</h3>
                                    <p className="text-sm text-slate-500 mb-5">
                                        We couldn&apos;t find any products matching your current selection.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            activeFilterChips.length > 0 ? clearFilters(true) : handleSelectAllCategories()
                                        }
                                        className="rounded-xl bg-[#23262F] hover:bg-black text-white px-6 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                                    >
                                        {activeFilterChips.length > 0 ? 'Clear Active Filters' : 'Browse All Categories'}
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                                        {gridProducts.map((product) => (
                                            <MarketplaceCard key={product.id} item={product} />
                                        ))}
                                    </div>

                                    {nextPageUrl && (
                                        <div className="flex justify-center mt-8">
                                            <button
                                                type="button"
                                                onClick={loadMoreProducts}
                                                disabled={isLoadingMore}
                                                className="rounded-xl border border-[#23262F] bg-white hover:bg-[#23262F] hover:text-white text-[#23262F] px-8 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                                            >
                                                {isLoadingMore ? 'Loading...' : 'Load More'}
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}

                            {seoContent && (
                                <div
                                    className="rounded-2xl bg-white border border-[#ECEFF2] p-6 mt-8 prose prose-sm max-w-none text-slate-700"
                                    dangerouslySetInnerHTML={{ __html: seoContent }}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

