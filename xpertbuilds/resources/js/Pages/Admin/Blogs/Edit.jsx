import React, { useState } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function Edit({ blog }) {
    const { data, setData, post, processing, errors } = useForm({
        _method: 'PUT',
        title: blog.title || '',
        slug: blog.slug || '',
        content: blog.content || '',
        image: null,
        remove_image: false,
        meta_title: blog.meta_title || '',
        meta_description: blog.meta_description || '',
        canonical_url: blog.canonical_url || '',
        schema_markup: blog.schema_markup || '',
    });

    const [preview, setPreview] = useState(null);
    const [existingRemoved, setExistingRemoved] = useState(false);

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setData((prev) => ({ ...prev, image: file, remove_image: false }));
        setPreview(URL.createObjectURL(file));
    };

    const handleRemoveExisting = () => {
        setExistingRemoved(true);
        setData('remove_image', true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('admin.blogs.update', blog.id), { forceFormData: true });
    };

    const currentImg = !existingRemoved && blog.image ? `/${blog.image}` : null;

    return (
        <AdminLayout title="Edit Blog">
            <Head title={`Admin · Edit ${blog.title}`} />

            <div className="max-w-4xl space-y-5">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-extrabold text-gray-900">Edit Blog</h1>
                    <Link
                        href={route('admin.blogs.index')}
                        className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                    >
                        Back to Blogs
                    </Link>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="rounded-2xl bg-white border border-gray-200 p-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-800 mb-1.5">Title *</label>
                                <input
                                    type="text"
                                    required
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                />
                                {errors.title && <p className="text-xs text-rose-600 mt-1">{errors.title}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-800 mb-1.5">Slug *</label>
                                <input
                                    type="text"
                                    required
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                />
                                {errors.slug && <p className="text-xs text-rose-600 mt-1">{errors.slug}</p>}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5">Featured Image</label>
                            {preview ? (
                                <div className="relative inline-block">
                                    <img src={preview} alt="Preview" className="h-44 rounded-xl object-cover border border-gray-200" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPreview(null);
                                            setData('image', null);
                                        }}
                                        className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/75 text-white flex items-center justify-center text-xs cursor-pointer"
                                    >
                                        <i className="fa-solid fa-xmark" />
                                    </button>
                                </div>
                            ) : currentImg ? (
                                <div className="space-y-2">
                                    <img src={currentImg} alt={blog.title} className="h-44 rounded-xl object-cover border border-gray-200" />
                                    <div className="flex items-center gap-3">
                                        <label className="text-xs font-bold text-blue-600 hover:underline cursor-pointer">
                                            Replace Image
                                            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleRemoveExisting}
                                            className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                                        >
                                            Remove current image
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <label className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 hover:border-black cursor-pointer">
                                    <i className="fa-solid fa-cloud-arrow-up text-xl text-gray-400 mb-1" />
                                    <span className="text-xs font-semibold text-gray-600">Upload Blog Cover (JPG, PNG, WEBP, max 2MB)</span>
                                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                                </label>
                            )}
                            {errors.image && <p className="text-xs text-rose-600 mt-1">{errors.image}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5">Content *</label>
                            <div className="rounded-xl overflow-hidden border border-gray-200 bg-white">
                                <ReactQuill
                                    theme="snow"
                                    value={data.content}
                                    onChange={(val) => setData('content', val)}
                                />
                            </div>
                            {errors.content && <p className="text-xs text-rose-600 mt-1">{errors.content}</p>}
                        </div>
                    </div>

                    {/* SEO & Structured Data */}
                    <div className="rounded-2xl bg-white border border-gray-200 p-6 space-y-4">
                        <h2 className="text-base font-bold text-gray-900">SEO &amp; Structured Data</h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-800 mb-1.5">Meta Title</label>
                                <input
                                    type="text"
                                    value={data.meta_title}
                                    onChange={(e) => setData('meta_title', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-800 mb-1.5">Canonical URL</label>
                                <input
                                    type="url"
                                    value={data.canonical_url}
                                    onChange={(e) => setData('canonical_url', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                />
                                {errors.canonical_url && <p className="text-xs text-rose-600 mt-1">{errors.canonical_url}</p>}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5">Meta Description</label>
                            <textarea
                                rows={3}
                                value={data.meta_description}
                                onChange={(e) => setData('meta_description', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-800 mb-1.5">Schema Markup (JSON-LD)</label>
                            <textarea
                                rows={4}
                                value={data.schema_markup}
                                onChange={(e) => setData('schema_markup', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs font-mono focus:border-black focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-xl bg-black hover:bg-gray-800 text-white px-7 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer"
                        >
                            {processing ? 'Updating...' : 'Update Blog'}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}

