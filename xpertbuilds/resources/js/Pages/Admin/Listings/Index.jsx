import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import AdminPagination from '@/Components/Admin/AdminPagination';
import { Link, router } from '@inertiajs/react';

export default function AdminListingsIndex({ listings, filters = {}, isApprovalsPage = false }) {
    const [search, setSearch] = useState(filters.search || '');
    const [listType, setListType] = useState(filters.list_type || '');
    const [status, setStatus] = useState(filters.status || '');
    const [featured, setFeatured] = useState(filters.featured || '');
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const applyFilters = (next = {}) => {
        router.get(
            route('admin.listings.index'),
            {
                search: next.search !== undefined ? next.search : search,
                list_type: next.list_type !== undefined ? next.list_type : listType,
                status: next.status !== undefined ? next.status : status,
                featured: next.featured !== undefined ? next.featured : featured,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleDelete = (item) => {
        setDeleteTarget(item);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(route('admin.listings.destroy', deleteTarget.slug), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminLayout title={isApprovalsPage ? 'Listing Approvals' : 'Listings'}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isApprovalsPage ? 'Listing Approvals' : 'Listings Management'}
                        </h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {isApprovalsPage
                                ? `Review and approve pending user listings (${listings.total} pending).`
                                : `Approve, feature, and manage SEO for all XpertBuilds listings (${listings.total} total).`}
                        </p>
                    </div>
                    <Link
                        href={route('admin.listings.create')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-black text-white text-sm font-medium rounded-xl hover:bg-gray-800 transition-colors"
                    >
                        <i className="fa-solid fa-plus text-xs" />
                        Add Listing
                    </Link>
                </div>

                {/* Filters */}
                <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters();
                        }}
                        className="flex-1 min-w-[220px] flex gap-2"
                    >
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search title, slug, or city..."
                            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                        />
                        <button type="submit" className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white">
                            Search
                        </button>
                    </form>

                    <select
                        value={listType}
                        onChange={(e) => {
                            setListType(e.target.value);
                            applyFilters({ list_type: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
                    >
                        <option value="">All Types</option>
                        <option value="normal">Normal</option>
                        <option value="auction">Auction</option>
                    </select>

                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            applyFilters({ status: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
                    >
                        <option value="">All Status</option>
                        <option value="inactive">Pending (Inactive)</option>
                        <option value="active">Active</option>
                        <option value="awarded">Awarded</option>
                        <option value="closed">Closed</option>
                        <option value="cancelled">Cancelled</option>
                    </select>

                    <select
                        value={featured}
                        onChange={(e) => {
                            setFeatured(e.target.value);
                            applyFilters({ featured: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
                    >
                        <option value="">All Featured</option>
                        <option value="1">Featured Only</option>
                        <option value="0">Not Featured</option>
                    </select>
                </div>

                {/* Table */}
                <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5 font-semibold">Listing</th>
                                    <th className="px-4 py-3.5 font-semibold">Seller</th>
                                    <th className="px-4 py-3.5 font-semibold">Type &amp; Price</th>
                                    <th className="px-4 py-3.5 font-semibold">Featured</th>
                                    <th className="px-4 py-3.5 font-semibold">Status</th>
                                    <th className="px-4 py-3.5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {listings.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                                            No listings found.
                                        </td>
                                    </tr>
                                ) : (
                                    listings.data.map((item) => {
                                        const thumb = Array.isArray(item.images) && item.images[0] ? item.images[0] : null;
                                        const videoThumb = !thumb && Array.isArray(item.videos) && item.videos[0] ? item.videos[0] : null;
                                        return (
                                            <tr key={item.id} className="hover:bg-gray-50/70">
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-11 w-14 rounded-xl bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                                                            {thumb ? (
                                                                <img src={thumb} alt="" className="w-full h-full object-cover" />
                                                            ) : videoThumb ? (
                                                                <video
                                                                    src={videoThumb}
                                                                    preload="metadata"
                                                                    muted
                                                                    className="w-full h-full object-cover bg-black"
                                                                />
                                                            ) : (
                                                                <i className="fa-solid fa-image text-gray-300"></i>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <Link
                                                                href={route('admin.listings.show', item.slug)}
                                                                className="font-semibold text-gray-900 hover:underline truncate block max-w-[200px]"
                                                            >
                                                                {item.title}
                                                            </Link>
                                                            <div className="text-xs text-gray-400 truncate max-w-[200px]">
                                                                {item.category?.name} · {item.city || 'No city'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-gray-600 text-xs">
                                                    <div className="font-semibold text-gray-800 truncate max-w-[150px]">{item.user?.name}</div>
                                                    <div className="truncate max-w-[150px]">{item.user?.email}</div>
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-700 mr-2">
                                                        {item.list_type}
                                                    </span>
                                                    <div className="text-xs font-bold text-gray-900 mt-1">
                                                        {item.list_type === 'auction'
                                                            ? `${Number(item.minimum_bid || 0).toLocaleString()} PKR`
                                                            : `${Number(item.price || 0).toLocaleString()} PKR`}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => router.post(route('admin.listings.toggle-featured', item.slug), {}, { preserveScroll: true })}
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                            item.is_featured ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                        }`}
                                                    >
                                                        {item.is_featured ? 'Featured' : 'Standard'}
                                                    </button>
                                                </td>
                                                <td className="px-4 py-4 whitespace-nowrap">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span
                                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                                item.status === 'active'
                                                                    ? 'bg-emerald-50 text-emerald-700'
                                                                    : item.status === 'inactive' || item.status === 'pending'
                                                                        ? 'bg-amber-50 text-amber-700'
                                                                        : item.status === 'rejected'
                                                                            ? 'bg-rose-50 text-rose-700'
                                                                            : 'bg-gray-100 text-gray-700'
                                                            }`}
                                                        >
                                                            {item.status === 'inactive' ? 'Pending' : item.status}
                                                        </span>
                                                        {item.pending_changes && (
                                                            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                                                Update Pending
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1">
                                                        <Link
                                                            href={route('admin.listings.show', item.slug)}
                                                            className="rounded-lg bg-gray-100 hover:bg-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-800"
                                                            title="Review & Approve"
                                                        >
                                                            <i className="fa-solid fa-eye mr-1"></i>
                                                            {item.pending_changes ? 'Review Changes' : 'Review'}
                                                        </Link>
                                                        {['inactive', 'pending'].includes(item.status) && (
                                                            <button
                                                                type="button"
                                                                onClick={() => router.post(route('admin.listings.approve', item.slug), {}, { preserveScroll: true })}
                                                                className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                                            >
                                                                Approve
                                                            </button>
                                                        )}
                                                        <Link
                                                            href={route('admin.listings.edit', item.slug)}
                                                            className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                                                            title="Edit & SEO"
                                                        >
                                                            <i className="fa-solid fa-pen-to-square"></i>
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                                                            title="Delete"
                                                        >
                                                            <i className="fa-solid fa-trash"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <AdminPagination paginator={listings} />
                </div>
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Listing?"
                message={`Are you sure you want to delete "${deleteTarget?.title || ''}"?`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </AdminLayout>
    );
}

