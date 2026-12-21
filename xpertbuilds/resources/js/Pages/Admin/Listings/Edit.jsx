import React from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Link, useForm } from '@inertiajs/react';

export default function AdminListingEdit({ listing }) {
    const isAuction = listing.list_type === 'auction';

    const { data, setData, put, processing, errors } = useForm({
        title: listing.title || '',
        status: listing.status || 'inactive',
        is_featured: Boolean(listing.is_featured),
        price: listing.price ?? '',
        stock: listing.stock ?? '',
        purchase_mode: listing.purchase_mode || 'whatsapp',
        minimum_bid: listing.minimum_bid ?? '',
        market_price: listing.market_price ?? '',
        winner_id: listing.winner_id ?? '',
        slug: listing.slug || '',
        meta_title: listing.meta_title || '',
        meta_description: listing.meta_description || '',
        canonical_url: listing.canonical_url || '',
        schema_markup: listing.schema_markup || '',
        og_image: listing.og_image || '',
        seo_keywords: listing.seo_keywords || '',
        robots: listing.robots || 'index,follow',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put(route('admin.listings.update', listing.slug));
    };

    return (
        <AdminLayout title={`Edit Listing - ${listing.title}`}>
            <div className="max-w-4xl space-y-6">
                <div>
                    <Link
                        href={route('admin.listings.index')}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-black mb-1"
                    >
                        <i className="fa-solid fa-arrow-left"></i>
                        Back to Listings
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-900">Edit Listing &amp; SEO</h1>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Seller: {listing.user?.name} · Category: {listing.category?.name} · Location: {listing.address || '—'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Listing Controls */}
                    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">Listing Controls</h2>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Title *</label>
                            <input
                                type="text"
                                required
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Status</label>
                                <select
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                                >
                                    <option value="inactive">Pending (Inactive)</option>
                                    <option value="active">Active</option>
                                    <option value="awarded">Awarded</option>
                                    <option value="closed">Closed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>

                            {!isAuction ? (
                                <>
                                    <div>
                                        <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Price (PKR)</label>
                                        <input
                                            type="number"
                                            value={data.price}
                                            onChange={(e) => setData('price', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Purchase Mode</label>
                                        <select
                                            value={data.purchase_mode}
                                            onChange={(e) => setData('purchase_mode', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                                        >
                                            <option value="whatsapp">WhatsApp Support</option>
                                            <option value="checkout">Direct Checkout</option>
                                        </select>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Minimum Bid (PKR)</label>
                                        <input
                                            type="number"
                                            value={data.minimum_bid}
                                            onChange={(e) => setData('minimum_bid', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Market Price (PKR)</label>
                                        <input
                                            type="number"
                                            value={data.market_price}
                                            onChange={(e) => setData('market_price', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </>
                            )}
                        </div>

                        <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer pt-1">
                            <input
                                type="checkbox"
                                checked={data.is_featured}
                                onChange={(e) => setData('is_featured', e.target.checked)}
                                className="rounded border-gray-300 text-black focus:ring-black"
                            />
                            Featured Listing (`is_featured`)
                        </label>
                    </div>

                    {/* Full SEO Editor */}
                    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-4">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">SEO Configuration</h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Slug *</label>
                                <input
                                    type="text"
                                    required
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono"
                                />
                                {errors.slug && <p className="text-xs text-red-600 mt-1">{errors.slug}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Robots</label>
                                <select
                                    value={data.robots}
                                    onChange={(e) => setData('robots', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                                >
                                    <option value="index,follow">index,follow</option>
                                    <option value="noindex,follow">noindex,follow</option>
                                    <option value="noindex,nofollow">noindex,nofollow</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Meta Title</label>
                            <input
                                type="text"
                                value={data.meta_title}
                                onChange={(e) => setData('meta_title', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Meta Description</label>
                            <textarea
                                rows={2}
                                value={data.meta_description}
                                onChange={(e) => setData('meta_description', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Canonical URL</label>
                                <input
                                    type="url"
                                    value={data.canonical_url}
                                    onChange={(e) => setData('canonical_url', e.target.value)}
                                    placeholder="https://xpertbuilds.com/listings/..."
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">OG Image URL</label>
                                <input
                                    type="text"
                                    value={data.og_image}
                                    onChange={(e) => setData('og_image', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">SEO Keywords</label>
                            <input
                                type="text"
                                value={data.seo_keywords}
                                onChange={(e) => setData('seo_keywords', e.target.value)}
                                placeholder="dha lahore house, 1 kanal villa, property"
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Schema Markup (JSON-LD)</label>
                            <textarea
                                rows={4}
                                value={data.schema_markup}
                                onChange={(e) => setData('schema_markup', e.target.value)}
                                placeholder='{"@context":"https://schema.org","@type":"Product"}'
                                className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono text-xs"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Link
                            href={route('admin.listings.index')}
                            className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                            {processing ? 'Saving...' : 'Update Listing'}
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}

