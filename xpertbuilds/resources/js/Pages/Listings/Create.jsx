import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import ListTypeSelection from '@/Components/SellSteps/ListTypeSelection';
import CategorySelection from '@/Components/SellSteps/CategorySelection';
import DetailsForm from '@/Components/SellSteps/DetailsForm';
import MediaUpload from '@/Components/SellSteps/MediaUpload';
import {
    appendOrderedImagesToFormData,
    buildInitialImageItems,
    createNewImageItems,
} from '@/Components/SortableImageGrid';

const STEPS = ['listType', 'category', 'details', 'media'];
const STEP_META = [
    { id: 'listType', label: 'Listing Type' },
    { id: 'category', label: 'Category' },
    { id: 'details', label: 'Details' },
    { id: 'media', label: 'Media' },
];

const getInitialWizardState = (listing, isDraft) => {
    if (!listing) {
        return { initialStep: 'listType', initialMaxIdx: 0 };
    }
    if (!isDraft) {
        return { initialStep: 'details', initialMaxIdx: 3 };
    }
    if (!listing.list_type) {
        return { initialStep: 'listType', initialMaxIdx: 0 };
    }
    if (!listing.category_id) {
        return { initialStep: 'category', initialMaxIdx: 1 };
    }
    const hasImages = Array.isArray(listing.images) && listing.images.length > 0;
    if (listing.title && listing.address && hasImages) {
        return { initialStep: 'media', initialMaxIdx: 3 };
    }
    return { initialStep: 'details', initialMaxIdx: 2 };
};

export default function CreateListing({ categories = [], listing = null, isDraft = false, defaultLocation = null, hasPendingChanges = false }) {
    const { errors: pageErrors = {} } = usePage().props;
    const [{ initialStep, initialMaxIdx }] = useState(() => getInitialWizardState(listing, isDraft));
    const [step, setStep] = useState(initialStep);
    const [maxStepIdx, setMaxStepIdx] = useState(initialMaxIdx);
    const [submitting, setSubmitting] = useState(false);
    const [clientErrors, setClientErrors] = useState({});
    const [currency, setCurrency] = useState('PKR');
    const [dynamicFields, setDynamicFields] = useState([]);

    const mergedErrors = { ...pageErrors, ...clientErrors };

    const validateStep = (targetStep) => {
        const nextErrors = {};

        if (targetStep === 'category') {
            if (!form.category_id) {
                nextErrors.category_id = 'Please select a main category to continue.';
            }
        }

        if (targetStep === 'details') {
            if (!String(form.title || '').trim()) {
                nextErrors.title = 'Title is required.';
            }
            if (!String(form.address || '').trim()) {
                nextErrors.address = 'Address / Location is required.';
            }

            if (form.list_type === 'auction') {
                if (!form.minimum_bid || Number(form.minimum_bid) < 1) {
                    nextErrors.minimum_bid = 'Minimum bid must be at least 1.';
                }
                const now = new Date();
                const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const tomorrowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

                if (!form.start_at) {
                    nextErrors.start_at = 'Start date & time is required.';
                } else {
                    const startDate = new Date(form.start_at);
                    const origStart = listing?.start_at ? formatDateTimeLocal(listing.start_at) : '';
                    if ((!listing || origStart !== form.start_at) && startDate < todayStart) {
                        nextErrors.start_at = 'Start date cannot be yesterday or earlier.';
                    }
                }

                if (!form.end_at) {
                    nextErrors.end_at = 'End date & time is required.';
                } else {
                    const endDate = new Date(form.end_at);
                    const origEnd = listing?.end_at ? formatDateTimeLocal(listing.end_at) : '';
                    if ((!listing || origEnd !== form.end_at) && endDate < tomorrowStart) {
                        nextErrors.end_at = 'End date must be tomorrow or later (today and past dates are not allowed).';
                    } else if (form.start_at && endDate <= new Date(form.start_at)) {
                        nextErrors.end_at = 'End date & time must be after the start date & time.';
                    }
                }
            } else {
                if (!form.purchase_mode) {
                    nextErrors.purchase_mode = 'Please select how buyers should purchase or inquire.';
                }
            }

            dynamicFields.forEach((df) => {
                if (!df.is_required) return;
                const val = form.category_features?.[df.field_name];
                const isEmpty =
                    val === undefined ||
                    val === null ||
                    (typeof val === 'string' && val.trim() === '') ||
                    (typeof val === 'boolean' && val === false);
                if (isEmpty) {
                    nextErrors[`category_features.${df.field_name}`] = `${df.label} is required.`;
                }
            });
        }

        if (targetStep === 'media') {
            if (imageItems.length + existingVideos.length + newVideos.length < 1) {
                nextErrors.media = 'Please upload at least 1 image or 1 video before submitting.';
            }
        }

        setClientErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0 && typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return false;
        }
        return true;
    };

    const goToStep = (targetStep) => {
        const currentIdx = STEPS.indexOf(step);
        const idx = STEPS.indexOf(targetStep);
        if (idx < 0) return;

        if (idx > currentIdx && !validateStep(step)) {
            return;
        }

        setClientErrors({});
        setStep(targetStep);
        setMaxStepIdx((prev) => Math.max(prev, idx));
    };

    const formatDateTimeLocal = (val) => {
        if (!val) return '';
        return String(val).replace(' ', 'T').slice(0, 16);
    };

    const getDefaultAuctionDates = () => {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        const fmt = (d) =>
            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        return { startAt: fmt(now), endAt: fmt(tomorrow) };
    };

    const [defaultAuctionDates] = useState(() => getDefaultAuctionDates());

    const [form, setForm] = useState({
        list_type: listing?.list_type || 'normal',
        category_id: listing?.category_id ? String(listing.category_id) : '',
        sub_category_id: listing?.sub_category_id ? String(listing.sub_category_id) : '',
        child_category_id: listing?.child_category_id ? String(listing.child_category_id) : '',
        title: listing?.title || '',
        description: listing?.description || '',
        address: listing?.address || defaultLocation?.address || '',
        country: listing?.country || defaultLocation?.country || '',
        state: listing?.state || defaultLocation?.state || '',
        city: listing?.city || defaultLocation?.city || '',
        area: listing?.area || defaultLocation?.area || '',
        latitude: listing?.latitude ?? defaultLocation?.latitude ?? '',
        longitude: listing?.longitude ?? defaultLocation?.longitude ?? '',
        map_url: listing?.map_url || defaultLocation?.map_url || '',
        price: listing?.price ?? '',
        discount_type: listing?.discount_type || '',
        discount_value: listing?.discount_value ?? '',
        stock: listing?.stock ?? '',
        purchase_mode: listing?.purchase_mode || 'whatsapp',
        variations: Array.isArray(listing?.variations) ? listing.variations : [],
        minimum_bid: listing?.minimum_bid ?? '',
        market_price: listing?.market_price ?? '',
        start_at: formatDateTimeLocal(listing?.start_at) || defaultAuctionDates.startAt,
        end_at: formatDateTimeLocal(listing?.end_at) || defaultAuctionDates.endAt,
        category_features: listing?.category_features || {},
    });

    const [imageItems, setImageItems] = useState(() => buildInitialImageItems(listing?.images));
    const [existingVideos, setExistingVideos] = useState(Array.isArray(listing?.videos) ? listing.videos : []);
    const [newVideos, setNewVideos] = useState([]);

    // Sync active header currency
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const readCurrency = () => {
            const saved = localStorage.getItem('xb_currency');
            if (saved && ['PKR', 'AED', 'USD'].includes(saved)) {
                setCurrency(saved);
            }
        };
        readCurrency();
        window.addEventListener('storage', readCurrency);
        const timer = setInterval(readCurrency, 1000);
        return () => {
            window.removeEventListener('storage', readCurrency);
            clearInterval(timer);
        };
    }, []);

    // Fetch dynamic fields whenever category or list_type changes
    useEffect(() => {
        const catId = form.child_category_id || form.sub_category_id || form.category_id;
        if (!catId) {
            setDynamicFields([]);
            return;
        }
        axios
            .get(`/get-dynamic-fields/${catId}/${form.list_type}`)
            .then((res) => setDynamicFields(res.data?.fields || []))
            .catch(() => setDynamicFields([]));
    }, [form.category_id, form.sub_category_id, form.child_category_id, form.list_type]);

    const setField = (key, val) => {
        setForm((prev) => ({ ...prev, [key]: val }));
        setClientErrors((prev) => {
            if (!prev[key]) return prev;
            const copy = { ...prev };
            delete copy[key];
            return copy;
        });
    };

    const progress = Math.round(((STEPS.indexOf(step) + 1) / STEPS.length) * 100);

    const submitForm = (statusMode) => {
        if (statusMode !== 'draft' && !validateStep('media')) {
            return;
        }
        setSubmitting(true);
        const fd = new FormData();

        fd.append('status', statusMode);
        fd.append('selected_currency', currency);

        Object.entries(form).forEach(([k, v]) => {
            if (k === 'variations' || k === 'category_features') {
                fd.append(k, JSON.stringify(v || (k === 'variations' ? [] : {})));
            } else if (v !== null && v !== undefined && v !== '') {
                fd.append(k, String(v));
            }
        });

        appendOrderedImagesToFormData(fd, imageItems);
        fd.append('existing_videos', JSON.stringify(existingVideos));
        newVideos.forEach((file) => fd.append('new_videos[]', file));

        let targetUrl = route('listings.store');
        if (listing) {
            fd.append('_method', 'PUT');
            targetUrl = isDraft
                ? route('listing-drafts.update', listing.id)
                : route('listings.update', listing.slug);
        }

        router.post(targetUrl, fd, {
            forceFormData: true,
            onFinish: () => setSubmitting(false),
            onError: () => {
                setStep('details');
            },
        });
    };

    return (
        <AppLayout title={listing ? 'Edit Listing' : 'Sell on XpertBuilds'}>
            <div className="bg-[#F4F6F9] min-h-[calc(100vh-80px)] py-3 sm:py-10 px-2 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto rounded-2xl sm:rounded-3xl bg-white border border-gray-200/90 shadow-sm overflow-hidden">
                    {/* Unified Wizard Header & Progress */}
                    <div className="px-4 sm:px-8 pt-4 sm:pt-6 pb-4 sm:pb-5 bg-gradient-to-b from-gray-50/90 to-white border-b border-gray-100">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                                    Step {STEPS.indexOf(step) + 1} of {STEPS.length}
                                </span>
                                <h1 className="text-lg font-extrabold text-gray-900">
                                    {listing ? (isDraft ? 'Resume Draft' : 'Edit Listing') : 'Post a New Listing'}
                                </h1>
                            </div>

                            <div className="flex items-center gap-2">
                                {STEPS.indexOf(step) > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => goToStep(STEPS[STEPS.indexOf(step) - 1])}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                    >
                                        <i className="fa-solid fa-arrow-left text-[11px]" />
                                        Back
                                    </button>
                                )}
                                {(!listing || isDraft) && (
                                    <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={() => submitForm('draft')}
                                        className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        Save as Draft
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden mb-4">
                            <div
                                className="h-full bg-black transition-all duration-300"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        {hasPendingChanges && (
                            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 flex items-center gap-2">
                                <i className="fa-solid fa-clock text-amber-600" />
                                You are viewing your pending edits awaiting admin approval. Your current listing remains live.
                            </div>
                        )}

                        {/* Clickable Step Navigation */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {STEP_META.map((s, idx) => {
                                const currentIdx = STEPS.indexOf(step);
                                const isCurrent = s.id === step;
                                const isCompleted = idx < currentIdx;
                                const isReachable = idx <= maxStepIdx;

                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        disabled={!isReachable}
                                        onClick={() => isReachable && goToStep(s.id)}
                                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all text-left ${
                                            isCurrent
                                                ? 'bg-black text-white shadow-xs'
                                                : isReachable
                                                ? 'bg-gray-100 text-gray-800 hover:bg-gray-200 cursor-pointer'
                                                : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                                        }`}
                                    >
                                        <span
                                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                                isCurrent
                                                    ? 'bg-white text-black'
                                                    : isCompleted
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-gray-200 text-gray-600'
                                            }`}
                                        >
                                            {isCompleted ? <i className="fa-solid fa-check text-[9px]" /> : idx + 1}
                                        </span>
                                        <span className="truncate">{s.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Unified Form Body */}
                    <div className="p-3.5 sm:p-8">

                {step === 'listType' && (
                    <ListTypeSelection
                        value={form.list_type}
                        onSelect={(type) => {
                            setField('list_type', type);
                            goToStep('category');
                        }}
                    />
                )}

                {step === 'category' && (
                    <CategorySelection
                        categories={categories}
                        categoryId={form.category_id}
                        subCategoryId={form.sub_category_id}
                        childCategoryId={form.child_category_id}
                        error={mergedErrors.category_id}
                        onChange={(cats) => {
                            setForm((prev) => ({ ...prev, ...cats }));
                            setClientErrors((prev) => {
                                if (!prev.category_id) return prev;
                                const copy = { ...prev };
                                delete copy.category_id;
                                return copy;
                            });
                        }}
                        onBack={() => goToStep('listType')}
                        onNext={() => goToStep('details')}
                    />
                )}

                {step === 'details' && (
                    <DetailsForm
                        form={form}
                        setField={setField}
                        currency={currency}
                        dynamicFields={dynamicFields}
                        errors={mergedErrors}
                        onBack={() => goToStep('category')}
                        onNext={() => goToStep('media')}
                    />
                )}

                {step === 'media' && (
                    <MediaUpload
                        imageItems={imageItems}
                        onChangeImageItems={setImageItems}
                        existingVideos={existingVideos}
                        newVideos={newVideos}
                        onAddImages={(files) => setImageItems((prev) => [...prev, ...createNewImageItems(files)])}
                        onAddVideos={(files) => setNewVideos((prev) => [...prev, ...files])}
                        onRemoveExistingVideo={(idx) => setExistingVideos((prev) => prev.filter((_, i) => i !== idx))}
                        onRemoveNewVideo={(idx) => setNewVideos((prev) => prev.filter((_, i) => i !== idx))}
                        onBack={() => goToStep('details')}
                        onSubmit={() => submitForm('inactive')}
                        submitting={submitting}
                        errors={mergedErrors}
                    />
                )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

