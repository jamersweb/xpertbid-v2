import React, { useMemo, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Link, useForm } from '@inertiajs/react';

const INPUT_TYPES = [
    'text',
    'number',
    'select',
    'radio',
    'checkbox',
    'textarea',
    'date',
    'email',
    'tel',
    'url',
];

export default function DynamicFieldForm({ field = null, categories = [], mode = 'create' }) {
    const isEditing = mode === 'edit' && Boolean(field);

    // Resolve initial 3-level selection when editing
    const initialPath = useMemo(() => {
        if (!field?.category_id) return { root: '', sub: '', child: '' };
        const targetId = Number(field.category_id);

        for (const root of categories) {
            if (root.id === targetId) return { root: String(root.id), sub: '', child: '' };
            const subs = root.sub_categories || root.subCategories || [];
            for (const sub of subs) {
                if (sub.id === targetId) return { root: String(root.id), sub: String(sub.id), child: '' };
                const children = sub.child_categories || sub.childCategories || [];
                for (const child of children) {
                    if (child.id === targetId) return { root: String(root.id), sub: String(sub.id), child: String(child.id) };
                }
            }
        }
        return { root: '', sub: '', child: '' };
    }, [field, categories]);

    const [rootId, setRootId] = useState(initialPath.root);
    const [subId, setSubId] = useState(initialPath.sub);
    const [childId, setChildId] = useState(initialPath.child);

    const { data, setData, post, put, processing, errors } = useForm({
        category_id: field?.category_id ? String(field.category_id) : '',
        listing_type: field?.listing_type || 'all',
        label: field?.label || '',
        field_name: field?.field_name || '',
        input_type: field?.input_type || 'text',
        options_text: Array.isArray(field?.options) ? field.options.join(', ') : '',
        is_required: Boolean(field?.is_required),
        sort_order: field?.sort_order ?? 0,
    });

    const selectedRoot = categories.find((c) => String(c.id) === String(rootId));
    const subCategories = selectedRoot?.sub_categories || selectedRoot?.subCategories || [];
    const selectedSub = subCategories.find((s) => String(s.id) === String(subId));
    const childCategories = selectedSub?.child_categories || selectedSub?.childCategories || [];

    const handleRootChange = (val) => {
        setRootId(val);
        setSubId('');
        setChildId('');
        setData('category_id', val);
    };

    const handleSubChange = (val) => {
        setSubId(val);
        setChildId('');
        setData('category_id', val || rootId);
    };

    const handleChildChange = (val) => {
        setChildId(val);
        setData('category_id', val || subId || rootId);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isEditing) {
            put(route('admin.dynamic-fields.update', field.id));
        } else {
            post(route('admin.dynamic-fields.store'));
        }
    };

    return (
        <AdminLayout title={isEditing ? `Edit Field - ${field.label}` : 'Add Dynamic Field'}>
            <div className="max-w-3xl space-y-6">
                <div>
                    <Link
                        href={route('admin.dynamic-fields.index')}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-black mb-1"
                    >
                        <i className="fa-solid fa-arrow-left"></i>
                        Back to Dynamic Fields
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-900">
                        {isEditing ? `Edit Dynamic Field: ${field.label}` : 'Create Dynamic Field'}
                    </h1>
                </div>

                <form onSubmit={handleSubmit} className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Field Label *</label>
                            <input
                                type="text"
                                required
                                value={data.label}
                                onChange={(e) => setData('label', e.target.value)}
                                placeholder="e.g. Bedrooms, Covered Area (sq.ft)"
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.label && <p className="text-xs text-red-600 mt-1">{errors.label}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                                Field Key <span className="lowercase font-normal text-gray-400">(auto if blank)</span>
                            </label>
                            <input
                                type="text"
                                value={data.field_name}
                                onChange={(e) => setData('field_name', e.target.value)}
                                placeholder="e.g. bedrooms"
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono focus:border-black focus:outline-none"
                            />
                            {errors.field_name && <p className="text-xs text-red-600 mt-1">{errors.field_name}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Main Category</label>
                            <select
                                value={rootId}
                                onChange={(e) => handleRootChange(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none"
                            >
                                <option value="">Global (All Categories)</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Sub Category</label>
                            <select
                                value={subId}
                                disabled={!rootId || subCategories.length === 0}
                                onChange={(e) => handleSubChange(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none disabled:bg-gray-50"
                            >
                                <option value="">All Subcategories</option>
                                {subCategories.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Child Category</label>
                            <select
                                value={childId}
                                disabled={!subId || childCategories.length === 0}
                                onChange={(e) => handleChildChange(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none disabled:bg-gray-50"
                            >
                                <option value="">All Child Categories</option>
                                {childCategories.map((ch) => (
                                    <option key={ch.id} value={ch.id}>{ch.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Listing Type *</label>
                            <select
                                value={data.listing_type}
                                onChange={(e) => setData('listing_type', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none"
                            >
                                <option value="all">All (Normal + Auction)</option>
                                <option value="normal">Normal Only</option>
                                <option value="auction">Auction Only</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Input Type *</label>
                            <select
                                value={data.input_type}
                                onChange={(e) => setData('input_type', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none"
                            >
                                {INPUT_TYPES.map((t) => (
                                    <option key={t} value={t}>{t}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Sort Order</label>
                            <input
                                type="number"
                                min={0}
                                value={data.sort_order}
                                onChange={(e) => setData('sort_order', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                    </div>

                    {['select', 'radio'].includes(data.input_type) && (
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                                Options (comma or newline separated)
                            </label>
                            <textarea
                                rows={3}
                                value={data.options_text}
                                onChange={(e) => setData('options_text', e.target.value)}
                                placeholder="e.g. 1 Bed, 2 Beds, 3 Beds, 4+ Beds"
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                    )}

                    <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.is_required}
                            onChange={(e) => setData('is_required', e.target.checked)}
                            className="rounded border-gray-300 text-black focus:ring-black"
                        />
                        Required field in Sell Form
                    </label>

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                        <Link
                            href={route('admin.dynamic-fields.index')}
                            className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                            {processing ? 'Saving...' : isEditing ? 'Update Field' : 'Create Field'}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}

