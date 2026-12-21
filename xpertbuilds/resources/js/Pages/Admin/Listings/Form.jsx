import React, { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import GoogleLocationPicker from '@/Components/GoogleLocationPicker';
import SortableImageGrid, {
    appendOrderedImagesToFormData,
    buildInitialImageItems,
    createNewImageItems,
} from '@/Components/SortableImageGrid';
import { Link, router, usePage } from '@inertiajs/react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const toDateTimeLocal = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val).slice(0, 16);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatSchema = (val) => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    try {
        return JSON.stringify(val, null, 2);
    } catch {
        return '';
    }
};

const resolveMediaUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
        return path;
    }
    return `/storage/${path}`;
};

export default function AdminListingForm({
    listing = null,
    mode = 'create',
    users = [],
    categories = [],
    defaultUserId = '',
}) {
    const isEdit = mode === 'edit' && Boolean(listing);
    const { errors = {} } = usePage().props;

    const [processing, setProcessing] = useState(false);
    const [mediaError, setMediaError] = useState('');
    const [userSearch, setUserSearch] = useState('');

    // Owner & core fields
    const [userId, setUserId] = useState(
        listing?.user_id ? String(listing.user_id) : String(defaultUserId || users[0]?.id || '')
    );
    const [listType, setListType] = useState(listing?.list_type || 'normal');
    const [categoryId, setCategoryId] = useState(listing?.category_id ? String(listing.category_id) : '');
    const [subCategoryId, setSubCategoryId] = useState(listing?.sub_category_id ? String(listing.sub_category_id) : '');
    const [childCategoryId, setChildCategoryId] = useState(listing?.child_category_id ? String(listing.child_category_id) : '');

    const [title, setTitle] = useState(listing?.title || '');
    const [description, setDescription] = useState(listing?.description || '');

    // Location
    const [location, setLocation] = useState({
        address: listing?.address || '',
        country: listing?.country || '',
        state: listing?.state || '',
        city: listing?.city || '',
        area: listing?.area || '',
        latitude: listing?.latitude ?? '',
        longitude: listing?.longitude ?? '',
        map_url: listing?.map_url || '',
    });

    // Normal listing fields
    const [purchaseMode, setPurchaseMode] = useState(listing?.purchase_mode || 'checkout');
    const [price, setPrice] = useState(listing?.price ?? '');
    const [discountType, setDiscountType] = useState(listing?.discount_type || '');
    const [discountValue, setDiscountValue] = useState(listing?.discount_value ?? '');
    const [stock, setStock] = useState(listing?.stock ?? 1);
    const [variations, setVariations] = useState(
        Array.isArray(listing?.variations) ? listing.variations : []
    );

    // Auction listing fields
    const defaultAuctionDates = useMemo(() => {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        const fmt = (d) =>
            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        return { startAt: fmt(now), endAt: fmt(tomorrow) };
    }, []);
    const [minimumBid, setMinimumBid] = useState(listing?.minimum_bid ?? '');
    const [marketPrice, setMarketPrice] = useState(listing?.market_price ?? '');
    const [startAt, setStartAt] = useState(toDateTimeLocal(listing?.start_at) || defaultAuctionDates.startAt);
    const [endAt, setEndAt] = useState(toDateTimeLocal(listing?.end_at) || defaultAuctionDates.endAt);
    const [winnerId, setWinnerId] = useState(listing?.winner_id ? String(listing.winner_id) : '');

    // Dynamic fields
    const [dynamicFields, setDynamicFields] = useState([]);
    const [categoryFeatures, setCategoryFeatures] = useState(
        listing?.category_features && typeof listing.category_features === 'object'
            ? listing.category_features
            : {}
    );

    // Media
    const [imageItems, setImageItems] = useState(() => buildInitialImageItems(listing?.images));
    const [existingVideos, setExistingVideos] = useState(
        Array.isArray(listing?.videos) ? listing.videos : []
    );
    const [newVideos, setNewVideos] = useState([]);

    // Admin controls
    const [status, setStatus] = useState(listing?.status || (isEdit ? 'pending' : 'active'));
    const [isFeatured, setIsFeatured] = useState(Boolean(listing?.is_featured));

    // SEO
    const [slug, setSlug] = useState(listing?.slug || '');
    const [metaTitle, setMetaTitle] = useState(listing?.meta_title || '');
    const [metaDescription, setMetaDescription] = useState(listing?.meta_description || '');
    const [canonicalUrl, setCanonicalUrl] = useState(listing?.canonical_url || '');
    const [ogImage, setOgImage] = useState(listing?.og_image || '');
    const [seoKeywords, setSeoKeywords] = useState(listing?.seo_keywords || '');
    const [robots, setRobots] = useState(listing?.robots || 'index, follow');
    const [schemaMarkup, setSchemaMarkup] = useState(formatSchema(listing?.schema_markup));

    // Category cascade helpers
    const selectedCategory = useMemo(
        () => categories.find((c) => String(c.id) === String(categoryId)) || null,
        [categories, categoryId]
    );
    const subCategories = useMemo(
        () => selectedCategory?.sub_categories || selectedCategory?.subCategories || [],
        [selectedCategory]
    );
    const selectedSubCategory = useMemo(
        () => subCategories.find((s) => String(s.id) === String(subCategoryId)) || null,
        [subCategories, subCategoryId]
    );
    const childCategories = useMemo(
        () => selectedSubCategory?.child_categories || selectedSubCategory?.childCategories || [],
        [selectedSubCategory]
    );

    const filteredUsers = useMemo(() => {
        const q = userSearch.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                u.name?.toLowerCase().includes(q) ||
                u.email?.toLowerCase().includes(q) ||
                u.role?.toLowerCase().includes(q)
        );
    }, [users, userSearch]);

    // Fetch dynamic fields for deepest selected category
    useEffect(() => {
        const targetCatId = childCategoryId || subCategoryId || categoryId;
        if (!targetCatId) {
            setDynamicFields([]);
            return;
        }
        let cancelled = false;
        fetch(`/get-dynamic-fields/${targetCatId}/${listType}`)
            .then((res) => (res.ok ? res.json() : { fields: [] }))
            .then((data) => {
                if (!cancelled) {
                    setDynamicFields(Array.isArray(data?.fields) ? data.fields : []);
                }
            })
            .catch(() => {
                if (!cancelled) setDynamicFields([]);
            });
        return () => {
            cancelled = true;
        };
    }, [categoryId, subCategoryId, childCategoryId, listType]);

    const handleCategoryChange = (val) => {
        setCategoryId(val);
        setSubCategoryId('');
        setChildCategoryId('');
    };

    const handleSubCategoryChange = (val) => {
        setSubCategoryId(val);
        setChildCategoryId('');
    };

    const addVariation = () => {
        setVariations((prev) => [...prev, { name: '', price: '', stock: 1, sku: '' }]);
    };

    const updateVariation = (idx, key, value) => {
        setVariations((prev) => prev.map((v, i) => (i === idx ? { ...v, [key]: value } : v)));
    };

    const removeVariation = (idx) => {
        setVariations((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (imageItems.length + existingVideos.length + newVideos.length < 1) {
            setMediaError('Please upload at least 1 image or 1 video.');
            if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            return;
        }
        setMediaError('');
        const fd = new FormData();

        if (isEdit) {
            fd.append('_method', 'PUT');
        }

        fd.append('user_id', userId);
        fd.append('list_type', listType);
        fd.append('category_id', categoryId);
        if (subCategoryId) fd.append('sub_category_id', subCategoryId);
        if (childCategoryId) fd.append('child_category_id', childCategoryId);

        fd.append('title', title);
        fd.append('description', description);
        fd.append('status', status);
        fd.append('is_featured', isFeatured ? '1' : '0');

        // Location
        fd.append('address', location.address || '');
        fd.append('country', location.country || '');
        fd.append('state', location.state || '');
        fd.append('city', location.city || '');
        fd.append('area', location.area || '');
        if (location.latitude !== '' && location.latitude !== null) {
            fd.append('latitude', String(location.latitude));
        }
        if (location.longitude !== '' && location.longitude !== null) {
            fd.append('longitude', String(location.longitude));
        }
        fd.append('map_url', location.map_url || '');

        // Normal vs Auction
        if (listType === 'normal') {
            fd.append('purchase_mode', purchaseMode);
            if (price !== '' && price !== null) fd.append('price', String(price));
            if (discountType) fd.append('discount_type', discountType);
            if (discountValue !== '' && discountValue !== null) {
                fd.append('discount_value', String(discountValue));
            }
            if (stock !== '' && stock !== null) fd.append('stock', String(stock));
            fd.append('variations', JSON.stringify(variations.filter((v) => v.name?.trim())));
        } else {
            if (minimumBid !== '' && minimumBid !== null) fd.append('minimum_bid', String(minimumBid));
            if (marketPrice !== '' && marketPrice !== null) fd.append('market_price', String(marketPrice));
            if (startAt) fd.append('start_at', startAt);
            if (endAt) fd.append('end_at', endAt);
            if (winnerId) fd.append('winner_id', winnerId);
        }

        // Dynamic features
        fd.append('category_features', JSON.stringify(categoryFeatures));

        // Media
        appendOrderedImagesToFormData(fd, imageItems);

        fd.append('existing_videos', JSON.stringify(existingVideos));
        newVideos.forEach((file) => fd.append('new_videos[]', file));

        // SEO
        if (slug) fd.append('slug', slug);
        fd.append('meta_title', metaTitle);
        fd.append('meta_description', metaDescription);
        fd.append('canonical_url', canonicalUrl);
        fd.append('og_image', ogImage);
        fd.append('seo_keywords', seoKeywords);
        fd.append('robots', robots);
        fd.append('schema_markup', schemaMarkup);

        const targetUrl = isEdit
            ? route('admin.listings.update', listing.slug)
            : route('admin.listings.store');

        router.post(targetUrl, fd, {
            forceFormData: true,
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
        });
    };

    const pageTitle = isEdit ? `Edit Listing: ${listing.title}` : 'Create Listing';

    const { todayMin, tomorrowMin } = useMemo(() => {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00`;
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        return { todayMin: fmt(today), tomorrowMin: fmt(tomorrow) };
    }, []);
    const endDateMin = startAt && startAt > tomorrowMin ? startAt : tomorrowMin;

    return (
        <AdminLayout title={pageTitle}>
            <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            href={route('admin.listings.index')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-black mb-1"
                        >
                            <i className="fa-solid fa-arrow-left" />
                            Back to Listings
                        </Link>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isEdit ? 'Edit Listing' : 'Create New Listing'}
                        </h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {isEdit
                                ? `Managing listing #${listing.id} (${listing.slug})`
                                : 'Publish a normal or auction listing on behalf of any user account.'}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('admin.listings.index')}
                            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-black text-white text-sm font-medium rounded-xl hover:bg-gray-800 disabled:opacity-50"
                        >
                            <i className={`fa-solid ${processing ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} />
                            {processing ? 'Saving...' : isEdit ? 'Update Listing' : 'Create Listing'}
                        </button>
                    </div>
                </div>

                {/* Error banner */}
                {(Object.keys(errors).length > 0 || mediaError) && (
                    <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
                        <div className="font-semibold mb-1">Please fix the following errors:</div>
                        <ul className="list-disc list-inside space-y-0.5">
                            {mediaError && <li>{mediaError}</li>}
                            {Object.entries(errors).map(([field, msg]) => (
                                <li key={field}>
                                    <span className="font-medium">{field}:</span> {msg}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left 2 Columns */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Account Owner & Listing Type */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
                            <h2 className="text-base font-semibold text-gray-900">Account &amp; Listing Type</h2>

                            {/* User Account Selector */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Seller / Account Owner <span className="text-red-500">*</span>
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
                                    <input
                                        type="text"
                                        value={userSearch}
                                        onChange={(e) => setUserSearch(e.target.value)}
                                        placeholder="Filter accounts by name/email..."
                                        className="sm:col-span-1 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                                    />
                                    <select
                                        value={userId}
                                        onChange={(e) => setUserId(e.target.value)}
                                        required
                                        className="sm:col-span-2 px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-black"
                                    >
                                        <option value="">Select user account...</option>
                                        {filteredUsers.map((u) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name} ({u.email}) {u.role ? `[${u.role}]` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {errors.user_id && <p className="text-xs text-red-600 mt-1">{errors.user_id}</p>}
                            </div>

                            {/* Listing Type */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Listing Type <span className="text-red-500">*</span>
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        { id: 'normal', label: 'Normal Listing', icon: 'fa-tag', desc: 'Fixed price, WhatsApp or checkout' },
                                        { id: 'auction', label: 'Auction Listing', icon: 'fa-gavel', desc: 'Bidding with start/end schedule' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setListType(opt.id)}
                                            className={`p-3.5 rounded-xl border text-left transition-all ${
                                                listType === opt.id
                                                    ? 'border-black bg-gray-900 text-white'
                                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 font-semibold text-sm">
                                                <i className={`fa-solid ${opt.icon}`} />
                                                {opt.label}
                                            </div>
                                            <div className={`text-xs mt-1 ${listType === opt.id ? 'text-gray-300' : 'text-gray-500'}`}>
                                                {opt.desc}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Categories & Dynamic Fields */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
                            <h2 className="text-base font-semibold text-gray-900">Category &amp; Specifications</h2>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Category <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={categoryId}
                                        onChange={(e) => handleCategoryChange(e.target.value)}
                                        required
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Sub Category
                                    </label>
                                    <select
                                        value={subCategoryId}
                                        onChange={(e) => handleSubCategoryChange(e.target.value)}
                                        disabled={!subCategories.length}
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white disabled:bg-gray-50"
                                    >
                                        <option value="">Select Sub Category</option>
                                        {subCategories.map((sub) => (
                                            <option key={sub.id} value={sub.id}>
                                                {sub.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Child Category
                                    </label>
                                    <select
                                        value={childCategoryId}
                                        onChange={(e) => setChildCategoryId(e.target.value)}
                                        disabled={!childCategories.length}
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white disabled:bg-gray-50"
                                    >
                                        <option value="">Select Child Category</option>
                                        {childCategories.map((child) => (
                                            <option key={child.id} value={child.id}>
                                                {child.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {dynamicFields.length > 0 && (
                                <div className="pt-4 border-t border-gray-100">
                                    <h3 className="text-sm font-medium text-gray-800 mb-3">Dynamic Category Fields</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {dynamicFields.map((field) => {
                                            const val = categoryFeatures[field.field_name] ?? '';
                                            const setVal = (v) =>
                                                setCategoryFeatures((prev) => ({ ...prev, [field.field_name]: v }));
                                            const opts = Array.isArray(field.options)
                                                ? field.options
                                                : typeof field.options === 'string' && field.options
                                                ? field.options.split(',').map((s) => s.trim())
                                                : [];

                                            return (
                                                <div key={field.id || field.field_name}>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                                        {field.label || field.field_name}
                                                        {field.is_required ? <span className="text-red-500"> *</span> : null}
                                                    </label>

                                                    {field.input_type === 'select' ? (
                                                        <select
                                                            value={val}
                                                            onChange={(e) => setVal(e.target.value)}
                                                            required={Boolean(field.is_required)}
                                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                                        >
                                                            <option value="">Select...</option>
                                                            {opts.map((opt) => (
                                                                <option key={opt} value={opt}>
                                                                    {opt}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    ) : field.input_type === 'textarea' ? (
                                                        <textarea
                                                            value={val}
                                                            onChange={(e) => setVal(e.target.value)}
                                                            rows={3}
                                                            required={Boolean(field.is_required)}
                                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                                        />
                                                    ) : field.input_type === 'checkbox' ? (
                                                        <label className="inline-flex items-center gap-2 text-sm text-gray-700 mt-1">
                                                            <input
                                                                type="checkbox"
                                                                checked={Boolean(val)}
                                                                onChange={(e) => setVal(e.target.checked)}
                                                                className="rounded border-gray-300"
                                                            />
                                                            Yes
                                                        </label>
                                                    ) : (
                                                        <input
                                                            type={field.input_type === 'number' ? 'number' : field.input_type === 'date' ? 'date' : 'text'}
                                                            value={val}
                                                            onChange={(e) => setVal(e.target.value)}
                                                            required={Boolean(field.is_required)}
                                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                                        />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Title & Description */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">Details</h2>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Title <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    required
                                    placeholder="e.g., Caterpillar 320D Excavator / Commercial Plot in DHA"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black"
                                />
                                {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Description <span className="text-red-500">*</span>
                                </label>
                                <div className="bg-white rounded-xl overflow-hidden border border-gray-200 [&_.ql-toolbar.ql-snow]:border-0 [&_.ql-toolbar.ql-snow]:border-b [&_.ql-toolbar.ql-snow]:border-gray-200 [&_.ql-toolbar.ql-snow]:bg-gray-50 [&_.ql-container.ql-snow]:border-0 [&_.ql-container.ql-snow]:min-h-[180px] [&_.ql-editor]:min-h-[180px]">
                                    <ReactQuill
                                        theme="snow"
                                        value={description}
                                        onChange={setDescription}
                                    />
                                </div>
                                {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
                            </div>
                        </div>

                        {/* Pricing / Auction */}
                        {listType === 'normal' ? (
                            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
                                <h2 className="text-base font-semibold text-gray-900">Pricing, Purchase Mode &amp; Variations (PKR)</h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Purchase Mode <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            value={purchaseMode}
                                            onChange={(e) => setPurchaseMode(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                        >
                                            <option value="checkout">Direct Checkout</option>
                                            <option value="whatsapp">WhatsApp Contact (XpertBuilds Support)</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Price (PKR) <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={price}
                                            onChange={(e) => setPrice(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Discount Type
                                        </label>
                                        <select
                                            value={discountType}
                                            onChange={(e) => setDiscountType(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                        >
                                            <option value="">No Discount</option>
                                            <option value="percent">Percentage (%)</option>
                                            <option value="fixed">Fixed Amount (PKR)</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Discount Value
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={discountValue}
                                            onChange={(e) => setDiscountValue(e.target.value)}
                                            disabled={!discountType}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl disabled:bg-gray-50"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Stock Quantity
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={stock}
                                            onChange={(e) => setStock(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                        />
                                    </div>
                                </div>

                                {/* Variations */}
                                <div className="pt-4 border-t border-gray-100 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-medium text-gray-800">Variations</h3>
                                        <button
                                            type="button"
                                            onClick={addVariation}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gray-100 hover:bg-gray-200 rounded-lg"
                                        >
                                            <i className="fa-solid fa-plus" />
                                            Add Variation
                                        </button>
                                    </div>
                                    {variations.map((v, idx) => (
                                        <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                                            <input
                                                type="text"
                                                placeholder="Name (e.g. 50kg Bag)"
                                                value={v.name || ''}
                                                onChange={(e) => updateVariation(idx, 'name', e.target.value)}
                                                className="col-span-4 px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                            />
                                            <input
                                                type="number"
                                                placeholder="Price (PKR)"
                                                value={v.price ?? ''}
                                                onChange={(e) => updateVariation(idx, 'price', e.target.value)}
                                                className="col-span-3 px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                            />
                                            <input
                                                type="number"
                                                placeholder="Stock"
                                                value={v.stock ?? ''}
                                                onChange={(e) => updateVariation(idx, 'stock', e.target.value)}
                                                className="col-span-2 px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                            />
                                            <input
                                                type="text"
                                                placeholder="SKU"
                                                value={v.sku || ''}
                                                onChange={(e) => updateVariation(idx, 'sku', e.target.value)}
                                                className="col-span-2 px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeVariation(idx)}
                                                className="col-span-1 text-red-500 hover:text-red-700 py-2"
                                                title="Remove variation"
                                            >
                                                <i className="fa-solid fa-trash" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                                <h2 className="text-base font-semibold text-gray-900">Auction Configuration (PKR)</h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Minimum Bid (PKR) <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={minimumBid}
                                            onChange={(e) => setMinimumBid(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Market Price / Reserve (PKR)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={marketPrice}
                                            onChange={(e) => setMarketPrice(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Start Date &amp; Time <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={startAt}
                                            min={todayMin}
                                            onChange={(e) => setStartAt(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                        />
                                        {errors.start_at && <p className="text-xs text-red-600 mt-1">{errors.start_at}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            End Date &amp; Time <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={endAt}
                                            min={endDateMin}
                                            onChange={(e) => setEndAt(e.target.value)}
                                            required
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                        />
                                        {errors.end_at && <p className="text-xs text-red-600 mt-1">{errors.end_at}</p>}
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            Winner Account (optional)
                                        </label>
                                        <select
                                            value={winnerId}
                                            onChange={(e) => setWinnerId(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                        >
                                            <option value="">No winner assigned</option>
                                            {users.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {u.name} ({u.email})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Location */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">Location</h2>
                            <GoogleLocationPicker
                                value={location}
                                onChange={(loc) => setLocation((prev) => ({ ...prev, ...loc }))}
                                error={errors.address}
                            />
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-gray-600 pt-2">
                                <div>
                                    <span className="font-medium">Country:</span> {location.country || '—'}
                                </div>
                                <div>
                                    <span className="font-medium">State:</span> {location.state || '—'}
                                </div>
                                <div>
                                    <span className="font-medium">City:</span> {location.city || '—'}
                                </div>
                                <div>
                                    <span className="font-medium">Coords:</span>{' '}
                                    {location.latitude && location.longitude
                                        ? `${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}`
                                        : '—'}
                                </div>
                            </div>
                        </div>

                        {/* Media */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
                            <div>
                                <h2 className="text-base font-semibold text-gray-900">Images &amp; Videos</h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Images: JPG, PNG, WEBP, GIF up to 10 MB each (max 12, auto-optimized to WebP). Videos: MP4, WEBM, MOV up to 15 MB each (max 4).
                                </p>
                            </div>

                            {/* Images */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-gray-700">Images</label>
                                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium cursor-pointer">
                                        <i className="fa-solid fa-image" />
                                        Upload Images
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                            className="hidden"
                                            onChange={(e) => {
                                                const files = Array.from(e.target.files || []);
                                                const valid = files.filter((f) => f.size <= 10 * 1024 * 1024);
                                                if (valid.length < files.length) {
                                                    setMediaError('Some images exceeded the 10 MB limit and were skipped.');
                                                }
                                                if (valid.length) {
                                                    setImageItems((prev) => [...prev, ...createNewImageItems(valid)]);
                                                }
                                                e.target.value = '';
                                            }}
                                        />
                                    </label>
                                </div>

                                <SortableImageGrid items={imageItems} onChange={setImageItems} />
                            </div>

                            {/* Videos */}
                            <div className="space-y-3 pt-4 border-t border-gray-100">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-gray-700">Videos</label>
                                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium cursor-pointer">
                                        <i className="fa-solid fa-video" />
                                        Upload Videos
                                        <input
                                            type="file"
                                            multiple
                                            accept="video/mp4,video/webm,video/quicktime"
                                            className="hidden"
                                            onChange={(e) => {
                                                const files = Array.from(e.target.files || []);
                                                const valid = files.filter((f) => f.size <= 15 * 1024 * 1024);
                                                if (valid.length < files.length) {
                                                    setMediaError('Some videos exceeded the 15 MB limit and were skipped.');
                                                }
                                                if (valid.length) setNewVideos((prev) => [...prev, ...valid]);
                                                e.target.value = '';
                                            }}
                                        />
                                    </label>
                                </div>

                                {(existingVideos.length > 0 || newVideos.length > 0) && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {existingVideos.map((vid, idx) => (
                                            <div key={`ev-${idx}`} className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                                                <video
                                                    src={resolveMediaUrl(vid)}
                                                    controls
                                                    preload="metadata"
                                                    className="w-full h-44 object-cover bg-black"
                                                />
                                                <div className="flex items-center justify-between px-3 py-2 text-xs">
                                                    <span className="truncate text-gray-600">{vid.split('/').pop()}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExistingVideos((prev) => prev.filter((_, i) => i !== idx))
                                                        }
                                                        className="text-red-600 font-medium hover:underline ml-2 shrink-0"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                        {newVideos.map((file, idx) => (
                                            <div key={`nv-${idx}`} className="rounded-xl overflow-hidden border border-dashed border-blue-300 bg-blue-50/40">
                                                <video
                                                    src={URL.createObjectURL(file)}
                                                    controls
                                                    preload="metadata"
                                                    className="w-full h-44 object-cover bg-black"
                                                />
                                                <div className="flex items-center justify-between px-3 py-2 text-xs">
                                                    <span className="truncate text-blue-800">
                                                        {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setNewVideos((prev) => prev.filter((_, i) => i !== idx))
                                                        }
                                                        className="text-red-600 font-medium hover:underline ml-2 shrink-0"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Status & SEO */}
                    <div className="space-y-6">
                        {/* Publishing / Moderation */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">Publishing &amp; Visibility</h2>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Status <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                >
                                    <option value="active">Active (Published)</option>
                                    <option value="pending">Pending Review</option>
                                    <option value="inactive">Inactive / Draft</option>
                                    <option value="sold">Sold</option>
                                    <option value="ended">Ended</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>

                            <label className="flex items-center justify-between p-3 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50">
                                <div>
                                    <div className="text-sm font-medium text-gray-900">Featured Listing</div>
                                    <div className="text-xs text-gray-500">Highlight in featured sections</div>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={isFeatured}
                                    onChange={(e) => setIsFeatured(e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-300"
                                />
                            </label>
                        </div>

                        {/* SEO */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">SEO &amp; Structured Data</h2>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Slug (leave blank to auto-generate)
                                </label>
                                <input
                                    type="text"
                                    value={slug}
                                    onChange={(e) => setSlug(e.target.value)}
                                    placeholder="caterpillar-320d-excavator"
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Meta Title</label>
                                <input
                                    type="text"
                                    value={metaTitle}
                                    onChange={(e) => setMetaTitle(e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Meta Description</label>
                                <textarea
                                    rows={3}
                                    value={metaDescription}
                                    onChange={(e) => setMetaDescription(e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Canonical URL</label>
                                <input
                                    type="url"
                                    value={canonicalUrl}
                                    onChange={(e) => setCanonicalUrl(e.target.value)}
                                    placeholder="https://xpertbuilds.com/listings/..."
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">OG Image URL</label>
                                <input
                                    type="text"
                                    value={ogImage}
                                    onChange={(e) => setOgImage(e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">SEO Keywords</label>
                                <input
                                    type="text"
                                    value={seoKeywords}
                                    onChange={(e) => setSeoKeywords(e.target.value)}
                                    placeholder="excavator, construction, lahore"
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Robots Meta</label>
                                <select
                                    value={robots}
                                    onChange={(e) => setRobots(e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
                                >
                                    <option value="index, follow">index, follow</option>
                                    <option value="noindex, follow">noindex, follow</option>
                                    <option value="index, nofollow">index, nofollow</option>
                                    <option value="noindex, nofollow">noindex, nofollow</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Schema Markup (JSON-LD)
                                </label>
                                <textarea
                                    rows={5}
                                    value={schemaMarkup}
                                    onChange={(e) => setSchemaMarkup(e.target.value)}
                                    placeholder='{"@context": "https://schema.org", "@type": "Product"}'
                                    className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-xl"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}

