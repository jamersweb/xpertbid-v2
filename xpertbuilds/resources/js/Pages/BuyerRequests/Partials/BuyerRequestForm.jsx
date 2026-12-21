import React, { useEffect, useMemo, useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { router, usePage } from '@inertiajs/react';
import GoogleLocationPicker from '@/Components/GoogleLocationPicker';
import FormLayout, { FieldError, FieldLabel, FormCard, inputClass } from './FormLayout';

export default function BuyerRequestForm({
    pageTitle = 'Create New Request',
    isEdit = false,
    categories = [],
    initialData = null,
    submitUrl,
    method = 'post',
    submitLabel = 'Publish Request',
    submittingLabel = 'Publishing...',
}) {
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

    const activeRate = useMemo(() => {
        if (currency === 'PKR') return 1;
        const match = (currencies || []).find((c) => String(c.code).toUpperCase() === currency);
        return Number(match?.rate_to_pkr || 1) || 1;
    }, [currency, currencies]);

    const [title, setTitle] = useState(initialData?.title || '');
    const [description, setDescription] = useState(initialData?.description || '');
    const [categoryId, setCategoryId] = useState(initialData?.category_id ? String(initialData.category_id) : '');
    const [subCategoryId, setSubCategoryId] = useState(initialData?.sub_category_id ? String(initialData.sub_category_id) : '');
    const [childCategoryId, setChildCategoryId] = useState(initialData?.child_category_id ? String(initialData.child_category_id) : '');

    const [budgetDisplay, setBudgetDisplay] = useState(() => {
        if (!initialData?.budget) return '';
        return String(Math.round(Number(initialData.budget)));
    });

    const [location, setLocation] = useState({
        address: initialData?.location_label || '',
        country: initialData?.country || '',
        state: initialData?.state || '',
        city: initialData?.city || '',
        latitude: initialData?.latitude || null,
        longitude: initialData?.longitude || null,
    });

    const [existingImages, setExistingImages] = useState(initialData?.images || []);
    const [removeImageIds, setRemoveImageIds] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [newPreviews, setNewPreviews] = useState([]);

    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const selectedRoot = useMemo(
        () => categories.find((c) => String(c.id) === String(categoryId)) || null,
        [categories, categoryId]
    );
    const subCategories = useMemo(
        () => selectedRoot?.sub_categories || selectedRoot?.subCategories || [],
        [selectedRoot]
    );
    const selectedSub = useMemo(
        () => subCategories.find((s) => String(s.id) === String(subCategoryId)) || null,
        [subCategories, subCategoryId]
    );
    const childCategories = useMemo(
        () => selectedSub?.child_categories || selectedSub?.childCategories || [],
        [selectedSub]
    );

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files || []);
        const remainingSlots = Math.max(0, 8 - existingImages.length - newFiles.length);
        const picked = files.slice(0, remainingSlots);
        if (picked.length === 0) return;

        setNewFiles((prev) => [...prev, ...picked]);
        const urls = picked.map((f) => URL.createObjectURL(f));
        setNewPreviews((prev) => [...prev, ...urls]);
        e.target.value = '';
    };

    const handleRemoveExisting = (imgId) => {
        setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
        setRemoveImageIds((prev) => [...prev, imgId]);
    };

    const handleRemoveNew = (idx) => {
        URL.revokeObjectURL(newPreviews[idx]);
        setNewFiles((prev) => prev.filter((_, i) => i !== idx));
        setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});

        const formData = new FormData();
        if (method.toLowerCase() === 'put') {
            formData.append('_method', 'PUT');
        }
        formData.append('title', title);
        formData.append('description', description);
        formData.append('category_id', categoryId);
        if (subCategoryId) formData.append('sub_category_id', subCategoryId);
        if (childCategoryId) formData.append('child_category_id', childCategoryId);

        if (budgetDisplay !== '' && !Number.isNaN(Number(budgetDisplay))) {
            const pkrBudget = currency === 'PKR' ? Number(budgetDisplay) : Number(budgetDisplay) * activeRate;
            formData.append('budget', String(Math.round(pkrBudget * 100) / 100));
        }

        if (location.address) formData.append('location_label', location.address);
        if (location.country) formData.append('country', location.country);
        if (location.state) formData.append('state', location.state);
        if (location.city) formData.append('city', location.city);
        if (location.latitude != null) formData.append('latitude', String(location.latitude));
        if (location.longitude != null) formData.append('longitude', String(location.longitude));

        removeImageIds.forEach((id) => formData.append('remove_image_ids[]', String(id)));
        newFiles.forEach((file) => formData.append('images[]', file));

        router.post(submitUrl, formData, {
            forceFormData: true,
            onError: (err) => setErrors(err || {}),
            onFinish: () => setSubmitting(false),
        });
    };

    return (
        <FormLayout
            title={pageTitle}
            isEdit={isEdit}
            buyerRequest={initialData}
            submitting={submitting}
            onSubmit={handleSubmit}
            submitLabel={submitLabel}
            submittingLabel={submittingLabel}
        >
            {/* Card 1: General Info */}
            <FormCard title="General info" description="Tell sellers exactly what you need.">
                <div className="space-y-4">
                    <div>
                        <FieldLabel required>Product / Request name</FieldLabel>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., 10 Marla Grey Structure Contractor"
                            className={inputClass(Boolean(errors.title))}
                        />
                        <FieldError message={errors.title} />
                    </div>

                    {/* Progressive Category Selection (matching xpertbid-v2) */}
                    <div className="space-y-4">
                        <div>
                            <FieldLabel required>Category</FieldLabel>
                            <select
                                required
                                value={categoryId}
                                onChange={(e) => {
                                    setCategoryId(e.target.value);
                                    setSubCategoryId('');
                                    setChildCategoryId('');
                                }}
                                className={inputClass(Boolean(errors.category_id))}
                            >
                                <option value="">Select category</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                            <FieldError message={errors.category_id} />
                        </div>

                        {categoryId && subCategories.length > 0 && (
                            <div>
                                <FieldLabel>Subcategory</FieldLabel>
                                <select
                                    value={subCategoryId}
                                    onChange={(e) => {
                                        setSubCategoryId(e.target.value);
                                        setChildCategoryId('');
                                    }}
                                    className={inputClass(Boolean(errors.sub_category_id))}
                                >
                                    <option value="">Select subcategory</option>
                                    {subCategories.map((sub) => (
                                        <option key={sub.id} value={sub.id}>
                                            {sub.name}
                                        </option>
                                    ))}
                                </select>
                                <FieldError message={errors.sub_category_id} />
                            </div>
                        )}

                        {subCategoryId && childCategories.length > 0 && (
                            <div>
                                <FieldLabel>Child Category</FieldLabel>
                                <select
                                    value={childCategoryId}
                                    onChange={(e) => setChildCategoryId(e.target.value)}
                                    className={inputClass(Boolean(errors.child_category_id))}
                                >
                                    <option value="">Select child category</option>
                                    {childCategories.map((ch) => (
                                        <option key={ch.id} value={ch.id}>
                                            {ch.name}
                                        </option>
                                    ))}
                                </select>
                                <FieldError message={errors.child_category_id} />
                            </div>
                        )}
                    </div>

                    <div>
                        <FieldLabel>Description</FieldLabel>
                        <div className="br-quill rounded-xl overflow-hidden border border-gray-200 bg-white">
                            <ReactQuill
                                theme="snow"
                                value={description}
                                onChange={setDescription}
                                placeholder="Size, quantity, condition, and other details..."
                            />
                        </div>
                        <FieldError message={errors.description} />
                    </div>
                </div>
            </FormCard>

            {/* Card 2: Budget & Location */}
            <FormCard title="Budget & Location" description="Help nearby sellers estimate and reach out accurately.">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <FieldLabel>Target Budget ({currency})</FieldLabel>
                        <input
                            type="number"
                            min="0"
                            step="any"
                            value={budgetDisplay}
                            onChange={(e) => setBudgetDisplay(e.target.value)}
                            placeholder={`Optional budget in ${currency}`}
                            className={inputClass(Boolean(errors.budget))}
                        />
                        <FieldError message={errors.budget} />
                    </div>

                    <div>
                        <GoogleLocationPicker
                            value={location}
                            onChange={(loc) => setLocation(loc)}
                            error={errors.location_label}
                        />
                        <p className="mt-1 text-[11px] text-slate-400">
                            Only City &amp; Country are shown publicly to sellers.
                        </p>
                    </div>
                </div>
            </FormCard>

            {/* Card 3: Reference Images */}
            <FormCard
                title="Reference Images"
                description="Add up to 8 photos or drawings to clarify your requirements."
            >
                <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-500">
                        {existingImages.length + newFiles.length} / 8 uploaded
                    </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {existingImages.map((img) => (
                        <div key={img.id} className="relative h-28 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 group">
                            <img src={img.url} alt="" className="w-full h-full object-cover" />
                            <button
                                type="button"
                                onClick={() => handleRemoveExisting(img.id)}
                                className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/70 text-white flex items-center justify-center text-xs hover:bg-rose-600 cursor-pointer"
                                aria-label="Remove image"
                            >
                                <i className="fa-solid fa-xmark" />
                            </button>
                        </div>
                    ))}

                    {newPreviews.map((src, idx) => (
                        <div key={src} className="relative h-28 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 group">
                            <img src={src} alt="" className="w-full h-full object-cover" />
                            <button
                                type="button"
                                onClick={() => handleRemoveNew(idx)}
                                className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/70 text-white flex items-center justify-center text-xs hover:bg-rose-600 cursor-pointer"
                                aria-label="Remove image"
                            >
                                <i className="fa-solid fa-xmark" />
                            </button>
                        </div>
                    ))}

                    {existingImages.length + newFiles.length < 8 && (
                        <label className="h-28 rounded-xl border-2 border-dashed border-gray-300 hover:border-slate-500 bg-slate-50/70 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-slate-900 cursor-pointer transition-colors">
                            <i className="fa-solid fa-cloud-arrow-up text-lg" />
                            <span className="text-xs font-semibold">Upload Photos</span>
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleFileSelect}
                                className="hidden"
                            />
                        </label>
                    )}
                </div>
                <FieldError message={errors.images} />
            </FormCard>
        </FormLayout>
    );
}
