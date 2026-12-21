import React from 'react';

const parseDynamicOptions = (options) => {
    if (Array.isArray(options)) {
        return options.filter((item) => String(item || '').trim() !== '');
    }

    if (typeof options === 'string') {
        const trimmed = options.trim();
        if (trimmed === '') return [];
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
                return parsed.filter((item) => String(item || '').trim() !== '');
            }
        } catch {
            // Fallback to comma split
        }
        return trimmed.split(',').map((item) => item.trim()).filter(Boolean);
    }

    return [];
};

const getSubCategories = (category) => {
    const list = category?.sub_categories || category?.subCategories;
    return Array.isArray(list) ? list : [];
};

const getChildCategories = (subCategory) => {
    const list = subCategory?.child_categories || subCategory?.childCategories;
    return Array.isArray(list) ? list : [];
};

export default function MarketplaceSidebar({
    isOpen = false,
    onClose,
    categories = [],
    currentCategory = null,
    currentTopCategory = null,
    currentSubcategory = null,
    subcategoryTabs = [],
    childCategoryTabs = [],
    onSelectAllCategories,
    onSelectCategory,
    currentType = 'auction',
    endingWithin = '',
    onChangeEndingWithin,
    bidStatus = '',
    onChangeBidStatus,
    priceMin = '',
    onChangePriceMin,
    priceMax = '',
    onChangePriceMax,
    dynamicFields = [],
    dynamicFilterValues = {},
    onChangeDynamicValue,
    onChangeCheckboxDynamic,
    onApplyFilters,
    onClearFilters,
    activeFilterCount = 0,
}) {
    const handleCategoryClick = (categoryObj) => {
        onSelectCategory(categoryObj);
        onClose?.();
    };

    const handleAllClick = () => {
        onSelectAllCategories();
        onClose?.();
    };

    const handlePriceKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            onApplyFilters();
        }
    };

    const currentSlug = currentCategory?.slug || '';
    const isAllSelected = !currentCategory && !currentTopCategory;
    const showChildLevel = Boolean(currentTopCategory && currentSubcategory && childCategoryTabs.length > 0);
    const activeSubcategories = currentTopCategory
        ? (subcategoryTabs.length > 0 ? subcategoryTabs : getSubCategories(currentTopCategory))
        : [];

    const sidebarInner = (
        <div className="flex h-full flex-col bg-white">
            {/* Mobile Drawer Header */}
            <div className="flex lg:hidden items-center justify-between border-b border-[#EEF2F6] px-4 py-3.5">
                <div className="flex items-center gap-2">
                    <i className="fa-solid fa-sliders text-[#43ACE9]" aria-hidden="true" />
                    <h3 className="text-[15px] font-bold text-[#23262F]">Categories &amp; Filters</h3>
                    {activeFilterCount > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#43ACE9] px-1.5 text-[11px] font-bold text-white">
                            {activeFilterCount}
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close categories and filters"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9] text-[#23262F] hover:bg-slate-200 cursor-pointer"
                >
                    <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
                </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-[18px] space-y-5">
                {/* Daraz-style Drill-down Categories */}
                <section>
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="text-[15px] font-extrabold text-[#23262F] tracking-tight">
                            {showChildLevel
                                ? currentSubcategory.name
                                : currentTopCategory
                                    ? currentTopCategory.name
                                    : 'Categories'}
                        </h4>
                        {!isAllSelected && (
                            <button
                                type="button"
                                onClick={handleAllClick}
                                className="text-xs font-semibold text-[#43ACE9] hover:underline cursor-pointer"
                            >
                                All Categories
                            </button>
                        )}
                    </div>

                    <div className="max-h-[36vh] min-h-[140px] overflow-y-auto pr-1 flex flex-col gap-0.5">
                        {!currentTopCategory ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleAllClick}
                                    className={`flex items-center justify-between w-full text-left px-3 py-2 rounded-xl text-[13.5px] font-semibold transition-colors cursor-pointer ${
                                        isAllSelected
                                            ? 'bg-[#EEF7FD] text-[#23262F] font-bold border border-[#43ACE9]/30'
                                            : 'text-[#334155] hover:bg-[#F8FAFC]'
                                    }`}
                                >
                                    <span className="truncate">All Categories</span>
                                </button>

                                {categories.map((root) => (
                                    <button
                                        key={root.id}
                                        type="button"
                                        onClick={() => handleCategoryClick(root)}
                                        className={`flex items-center justify-between w-full text-left px-3 py-2 rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer ${
                                            currentSlug === root.slug
                                                ? 'bg-[#EEF7FD] text-[#23262F] font-bold border border-[#43ACE9]/30'
                                                : 'text-[#334155] hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                        <span className="truncate">{root.name}</span>
                                        <i className="fa-solid fa-chevron-right text-[10px] text-slate-400 shrink-0" aria-hidden="true" />
                                    </button>
                                ))}
                            </>
                        ) : showChildLevel ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleCategoryClick(currentTopCategory)}
                                    className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold text-[#43ACE9] hover:bg-[#F8FAFC] mb-1 cursor-pointer"
                                >
                                    <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
                                    <span className="truncate">Back to {currentTopCategory.name}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleCategoryClick(currentSubcategory)}
                                    className={`flex items-center justify-between w-full text-left px-3 py-2 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                                        currentSlug === currentSubcategory.slug
                                            ? 'bg-[#EEF7FD] text-[#23262F] font-bold border border-[#43ACE9]/30'
                                            : 'text-[#334155] font-medium hover:bg-[#F8FAFC]'
                                    }`}
                                >
                                    <span className="truncate">All {currentSubcategory.name}</span>
                                </button>

                                {childCategoryTabs.map((child) => (
                                    <button
                                        key={child.id}
                                        type="button"
                                        onClick={() => handleCategoryClick(child)}
                                        className={`flex items-center justify-between w-full text-left px-3 py-2 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                                            currentSlug === child.slug
                                                ? 'bg-[#EEF7FD] text-[#23262F] font-bold border border-[#43ACE9]/30'
                                                : 'text-[#334155] font-medium hover:bg-[#F8FAFC]'
                                        }`}
                                    >
                                        <span className="truncate">{child.name}</span>
                                    </button>
                                ))}
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={handleAllClick}
                                    className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold text-[#43ACE9] hover:bg-[#F8FAFC] mb-1 cursor-pointer"
                                >
                                    <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
                                    <span>All Categories</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleCategoryClick(currentTopCategory)}
                                    className={`flex items-center justify-between w-full text-left px-3 py-2 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                                        currentSlug === currentTopCategory.slug
                                            ? 'bg-[#EEF7FD] text-[#23262F] font-bold border border-[#43ACE9]/30'
                                            : 'text-[#334155] font-medium hover:bg-[#F8FAFC]'
                                    }`}
                                >
                                    <span className="truncate">All {currentTopCategory.name}</span>
                                </button>

                                {activeSubcategories.length > 0 ? (
                                    activeSubcategories.map((sub) => {
                                        const hasChildren = getChildCategories(sub).length > 0;
                                        return (
                                            <button
                                                key={sub.id}
                                                type="button"
                                                onClick={() => handleCategoryClick(sub)}
                                                className={`flex items-center justify-between w-full text-left px-3 py-2 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                                                    currentSlug === sub.slug
                                                        ? 'bg-[#EEF7FD] text-[#23262F] font-bold border border-[#43ACE9]/30'
                                                        : 'text-[#334155] font-medium hover:bg-[#F8FAFC]'
                                                }`}
                                            >
                                                <span className="truncate">{sub.name}</span>
                                                {hasChildren && (
                                                    <i className="fa-solid fa-chevron-right text-[10px] text-slate-400 shrink-0" aria-hidden="true" />
                                                )}
                                            </button>
                                        );
                                    })
                                ) : (
                                    <p className="px-3 py-2 text-xs text-slate-400">
                                        No subcategories in this category.
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </section>

                {/* Filters Section */}
                <section className="border-t border-[#EEF2F6] pt-4 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <h4 className="text-[15px] font-extrabold text-[#23262F] tracking-tight">Filters</h4>
                            {activeFilterCount > 0 && (
                                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#43ACE9] px-1.5 text-[11px] font-bold text-white">
                                    {activeFilterCount}
                                </span>
                            )}
                        </div>
                        {activeFilterCount > 0 && (
                            <button
                                type="button"
                                onClick={onClearFilters}
                                className="text-xs font-semibold text-[#43ACE9] hover:underline cursor-pointer"
                            >
                                Clear All
                            </button>
                        )}
                    </div>

                    {/* Price Range */}
                    <div>
                        <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-1.5">
                            Price Range (PKR)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="0"
                                inputMode="numeric"
                                placeholder="Min"
                                value={priceMin}
                                onChange={(e) => onChangePriceMin(e.target.value)}
                                onKeyDown={handlePriceKeyDown}
                                aria-label="Minimum price"
                                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                            />
                            <span className="text-slate-400 font-semibold">-</span>
                            <input
                                type="number"
                                min="0"
                                inputMode="numeric"
                                placeholder="Max"
                                value={priceMax}
                                onChange={(e) => onChangePriceMax(e.target.value)}
                                onKeyDown={handlePriceKeyDown}
                                aria-label="Maximum price"
                                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Auction-Specific Filters */}
                    {currentType === 'auction' && (
                        <>
                            <div>
                                <label htmlFor="mp-filter-ending" className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-1.5">
                                    Ending Within
                                </label>
                                <select
                                    id="mp-filter-ending"
                                    value={endingWithin}
                                    onChange={(e) => onChangeEndingWithin(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                                >
                                    <option value="">Any Time</option>
                                    <option value="24h">24 Hours</option>
                                    <option value="3d">3 Days</option>
                                    <option value="7d">7 Days</option>
                                </select>
                            </div>

                            <div>
                                <label htmlFor="mp-filter-bid-status" className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-1.5">
                                    Bid Status
                                </label>
                                <select
                                    id="mp-filter-bid-status"
                                    value={bidStatus}
                                    onChange={(e) => onChangeBidStatus(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                                >
                                    <option value="">All Auctions</option>
                                    <option value="has_bids">Has Bids</option>
                                    <option value="no_bids">No Bids Yet</option>
                                </select>
                            </div>
                        </>
                    )}

                    {/* Dynamic Category Fields */}
                    {dynamicFields.map((field) => {
                        const key = `df_${field.id}`;
                        const inputType = String(field.input_type || '').toLowerCase();
                        const options = parseDynamicOptions(field.options);

                        if (options.length === 0) return null;

                        const fieldLabel = field.label || field.field_name || `Field ${field.id}`;
                        const selectedValue = dynamicFilterValues[key];

                        return (
                            <div key={field.id}>
                                <label className="block text-xs font-bold text-[#475569] uppercase tracking-wider mb-1.5">
                                    {fieldLabel}
                                </label>

                                {inputType === 'radio' ? (
                                    <div className="space-y-1.5">
                                        {options.map((option) => (
                                            <label key={`${field.id}-${option}`} className="flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name={`dynamic-radio-${field.id}`}
                                                    value={option}
                                                    checked={String(selectedValue || '') === option}
                                                    onChange={() => onChangeDynamicValue(key, option)}
                                                    className="h-4 w-4 text-[#23262F] focus:ring-[#43ACE9]"
                                                />
                                                <span>{option}</span>
                                            </label>
                                        ))}
                                    </div>
                                ) : inputType === 'checkbox' ? (
                                    <div className="space-y-1.5">
                                        {options.map((option) => {
                                            const values = Array.isArray(selectedValue)
                                                ? selectedValue
                                                : selectedValue
                                                    ? [String(selectedValue)]
                                                    : [];
                                            return (
                                                <label key={`${field.id}-${option}`} className="flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={values.includes(option)}
                                                        onChange={(e) => onChangeCheckboxDynamic(field.id, option, e.target.checked)}
                                                        className="h-4 w-4 rounded text-[#23262F] focus:ring-[#43ACE9]"
                                                    />
                                                    <span>{option}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <select
                                        value={Array.isArray(selectedValue) ? '' : selectedValue || ''}
                                        onChange={(e) => onChangeDynamicValue(key, e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                                    >
                                        <option value="">All</option>
                                        {options.map((option) => (
                                            <option key={`${field.id}-${option}`} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        );
                    })}
                </section>
            </div>

            {/* Sticky Footer */}
            <div className="border-t border-[#EEF2F6] p-3.5 bg-white flex items-center gap-2.5">
                <button
                    type="button"
                    onClick={onClearFilters}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-[#334155] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                    Clear
                </button>
                <button
                    type="button"
                    onClick={onApplyFilters}
                    className="flex-[1.5] rounded-xl bg-[#23262F] py-2.5 text-sm font-semibold text-white hover:bg-black transition-colors cursor-pointer"
                >
                    Apply Filters
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Sticky Sidebar */}
            <aside
                className="hidden lg:flex flex-col sticky top-3 bg-white border border-[#ECEFF2] rounded-[20px] shadow-[0_8px_28px_rgba(15,23,42,0.05)] h-[calc(100vh-24px)] overflow-hidden"
                aria-label="Categories and filters"
            >
                {sidebarInner}
            </aside>

            {/* Mobile Slide-Over Drawer */}
            {isOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
                        onClick={onClose}
                        aria-hidden="true"
                    />
                    <aside
                        className="relative z-10 w-[86vw] max-w-[340px] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
                        aria-label="Categories and filters"
                    >
                        {sidebarInner}
                    </aside>
                </div>
            )}
        </>
    );
}

