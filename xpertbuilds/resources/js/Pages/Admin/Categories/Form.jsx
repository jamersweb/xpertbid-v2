import React, { useEffect, useMemo, useRef, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Link, useForm } from '@inertiajs/react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

export default function CategoryForm({ category = null, categories = [], mode = 'create' }) {
    const imageInputRef = useRef(null);
    const iconInputRef = useRef(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [iconPreview, setIconPreview] = useState(null);

    const isEditing = mode === 'edit' && Boolean(category);

    const { data, setData, post, processing, errors } = useForm({
        _method: isEditing ? 'PUT' : 'POST',
        name: category?.name || '',
        parent_id: category?.parent_id || '',
        sub_category_id: category?.sub_category_id || '',
        slug: category?.slug || '',
        image: null,
        icon: null,
        meta_title: category?.meta_title || '',
        meta_description: category?.meta_description || '',
        canonical_url: category?.canonical_url || '',
        seo_content: category?.seo_content || '',
        seo_short_content: category?.seo_short_content || '',
        schema_markup: category?.schema_markup || '',
    });

    useEffect(() => {
        if (!data.image) {
            setImagePreview(null);
            return undefined;
        }
        const url = URL.createObjectURL(data.image);
        setImagePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [data.image]);

    useEffect(() => {
        if (!data.icon) {
            setIconPreview(null);
            return undefined;
        }
        const url = URL.createObjectURL(data.icon);
        setIconPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [data.icon]);

    const currentImageUrl = useMemo(() => {
        if (!isEditing || !category?.image) return null;
        return category.image.startsWith('http') ? category.image : `/${String(category.image).replace(/^\/+/, '')}`;
    }, [category, isEditing]);

    const currentIconUrl = useMemo(() => {
        if (!isEditing || !category?.icon) return null;
        return category.icon.startsWith('http') ? category.icon : `/${String(category.icon).replace(/^\/+/, '')}`;
    }, [category, isEditing]);

    const selectedParent = categories.find((item) => String(item.id) === String(data.parent_id));
    const subCategories = selectedParent?.subCategories || selectedParent?.sub_categories || [];

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = isEditing ? route('admin.categories.update', category.id) : route('admin.categories.store');
        post(url, { forceFormData: true });
    };

    return (
        <AdminLayout title={isEditing ? `Edit Category - ${category.name}` : 'Create Category'}>
            <div className="max-w-4xl space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <Link
                            href={route('admin.categories.index')}
                            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-black mb-1"
                        >
                            <i className="fa-solid fa-arrow-left"></i>
                            Back to Categories
                        </Link>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isEditing ? `Edit Category: ${category.name}` : 'Add New Category'}
                        </h1>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">Basic Details</h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Category Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                />
                                {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Slug (optional)</label>
                                <input
                                    type="text"
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    placeholder="auto-generated-from-name"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                />
                                {errors.slug && <p className="text-xs text-red-600 mt-1">{errors.slug}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Main Category (Parent)</label>
                                <select
                                    value={data.parent_id}
                                    onChange={(e) => {
                                        setData((prev) => ({
                                            ...prev,
                                            parent_id: e.target.value,
                                            sub_category_id: '',
                                        }));
                                    }}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none"
                                >
                                    <option value="">None (Main Category)</option>
                                    {categories
                                        .filter((c) => !isEditing || c.id !== category.id)
                                        .map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                </select>
                                {errors.parent_id && <p className="text-xs text-red-600 mt-1">{errors.parent_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Sub Category (Level 2)</label>
                                <select
                                    value={data.sub_category_id}
                                    disabled={!data.parent_id || subCategories.length === 0}
                                    onChange={(e) => setData('sub_category_id', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none disabled:bg-gray-50"
                                >
                                    <option value="">None (Subcategory)</option>
                                    {subCategories
                                        .filter((s) => !isEditing || s.id !== category.id)
                                        .map((s) => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                </select>
                                {errors.sub_category_id && <p className="text-xs text-red-600 mt-1">{errors.sub_category_id}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Category Image</label>
                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setData('image', e.target.files?.[0] || null)}
                                    className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-semibold hover:file:bg-gray-200"
                                />
                                {errors.image && <p className="text-xs text-red-600 mt-1">{errors.image}</p>}
                                {(imagePreview || currentImageUrl) && (
                                    <img
                                        src={imagePreview || currentImageUrl}
                                        alt="Category preview"
                                        className="mt-2 h-20 w-20 rounded-xl object-cover border border-gray-200"
                                    />
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Category Icon</label>
                                <input
                                    ref={iconInputRef}
                                    type="file"
                                    accept="image/*,.svg"
                                    onChange={(e) => setData('icon', e.target.files?.[0] || null)}
                                    className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-semibold hover:file:bg-gray-200"
                                />
                                {errors.icon && <p className="text-xs text-red-600 mt-1">{errors.icon}</p>}
                                {(iconPreview || currentIconUrl) && (
                                    <img
                                        src={iconPreview || currentIconUrl}
                                        alt="Icon preview"
                                        className="mt-2 h-14 w-14 rounded-xl object-contain border border-gray-200 p-1"
                                    />
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">SEO &amp; Content</h2>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Meta Title</label>
                            <input
                                type="text"
                                value={data.meta_title}
                                onChange={(e) => setData('meta_title', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Meta Description</label>
                            <textarea
                                rows={2}
                                value={data.meta_description}
                                onChange={(e) => setData('meta_description', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Canonical URL</label>
                            <input
                                type="url"
                                value={data.canonical_url}
                                onChange={(e) => setData('canonical_url', e.target.value)}
                                placeholder="https://xpertbuilds.com/categories/..."
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.canonical_url && <p className="text-xs text-red-600 mt-1">{errors.canonical_url}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-2">SEO Short Content</label>
                            <div className="admin-category-quill rounded-2xl border border-gray-200 overflow-hidden bg-white">
                                <ReactQuill
                                    theme="snow"
                                    value={data.seo_short_content}
                                    onChange={(value) => setData('seo_short_content', value)}
                                    placeholder="Short SEO copy..."
                                />
                            </div>
                            {errors.seo_short_content && <p className="text-xs text-red-600 mt-1">{errors.seo_short_content}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-2">SEO Content</label>
                            <div className="admin-category-quill rounded-2xl border border-gray-200 overflow-hidden bg-white">
                                <ReactQuill
                                    theme="snow"
                                    value={data.seo_content}
                                    onChange={(value) => setData('seo_content', value)}
                                    placeholder="Long SEO content..."
                                />
                            </div>
                            {errors.seo_content && <p className="text-xs text-red-600 mt-1">{errors.seo_content}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Schema Markup (JSON-LD)</label>
                            <textarea
                                rows={5}
                                value={data.schema_markup}
                                onChange={(e) => setData('schema_markup', e.target.value)}
                                placeholder='{"@context":"https://schema.org","@type":"CollectionPage"}'
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 font-mono text-xs text-gray-900 focus:border-black focus:outline-none"
                            />
                            {errors.schema_markup && <p className="text-xs text-red-600 mt-1">{errors.schema_markup}</p>}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route('admin.categories.index')}
                            className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                            {processing ? 'Saving...' : isEditing ? 'Update Category' : 'Create Category'}
                        </button>
                    </div>
                </form>
            </div>
            <style dangerouslySetInnerHTML={{ __html: `
                .admin-category-quill .ql-toolbar.ql-snow {
                    border: none;
                    border-bottom: 1px solid #e5e7eb;
                    background: #f9fafb;
                }
                .admin-category-quill .ql-container.ql-snow {
                    border: none;
                    min-height: 180px;
                    font-size: 14px;
                    font-family: inherit;
                }
                .admin-category-quill .ql-editor {
                    min-height: 180px;
                }
            ` }} />
        </AdminLayout>
    );
}

