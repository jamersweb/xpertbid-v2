import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import AdminPagination from '@/Components/Admin/AdminPagination';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';

export default function AdminBidsIndex({ bids, auctions = [], users = [], filters = {} }) {
    const { auth } = usePage().props;
    const permissions = new Set(auth?.permissions || []);
    const isFullAdmin = ['admin', 'superadmin'].includes(String(auth?.user?.role || '').toLowerCase());
    const canCreate = isFullAdmin || permissions.has('bid-create');
    const canEdit = isFullAdmin || permissions.has('bid-edit');
    const canDelete = isFullAdmin || permissions.has('bid-delete');

    const [search, setSearch] = useState(filters.search || '');
    const [listingId, setListingId] = useState(filters.listing_id || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingBid, setEditingBid] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const { data, setData, post, put, processing, errors, reset } = useForm({
        listing_id: auctions[0]?.id ? String(auctions[0].id) : '',
        user_id: users[0]?.id ? String(users[0].id) : '',
        bid_amount: '',
        bid_source: 'admin',
    });

    const applyFilters = (next = {}) => {
        router.get(
            route('admin.bids.index'),
            {
                search: next.search !== undefined ? next.search : search,
                listing_id: next.listing_id !== undefined ? next.listing_id : listingId,
            },
            { preserveState: true, replace: true }
        );
    };

    const openCreateModal = () => {
        setEditingBid(null);
        reset();
        setData({
            listing_id: auctions[0]?.id ? String(auctions[0].id) : '',
            user_id: users[0]?.id ? String(users[0].id) : '',
            bid_amount: '',
            bid_source: 'admin',
        });
        setModalOpen(true);
    };

    const openEditModal = (bid) => {
        setEditingBid(bid);
        setData({
            listing_id: String(bid.listing_id),
            user_id: String(bid.user_id),
            bid_amount: String(bid.bid_amount),
            bid_source: bid.bid_source || 'web',
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingBid) {
            put(route('admin.bids.update', editingBid.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            post(route('admin.bids.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(route('admin.bids.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminLayout title="Bids">
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Bids Management</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage auction bids across XpertBuilds ({bids.total} total).
                        </p>
                    </div>
                    {canCreate && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-black text-white text-sm font-medium rounded-xl hover:bg-gray-800 transition-colors"
                        >
                            <i className="fa-solid fa-plus text-xs" />
                            Add Bid
                        </button>
                    )}
                </div>

                {/* Filters */}
                <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters();
                        }}
                        className="flex flex-1 min-w-[220px] gap-2"
                    >
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search listing title or bidder name/email..."
                            className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
                        >
                            Search
                        </button>
                    </form>

                    <select
                        value={listingId}
                        onChange={(e) => {
                            setListingId(e.target.value);
                            applyFilters({ listing_id: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm max-w-xs"
                    >
                        <option value="">All Auctions</option>
                        {auctions.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.title}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Table */}
                <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-4 py-3.5 font-semibold">Auction Listing</th>
                                    <th className="px-4 py-3.5 font-semibold">Bidder</th>
                                    <th className="px-4 py-3.5 font-semibold">Bid Amount</th>
                                    <th className="px-4 py-3.5 font-semibold">Source</th>
                                    <th className="px-4 py-3.5 font-semibold">Placed At</th>
                                    <th className="px-4 py-3.5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {bids.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                                            No bids found.
                                        </td>
                                    </tr>
                                ) : (
                                    bids.data.map((bid) => (
                                        <tr key={bid.id} className="hover:bg-gray-50/70">
                                            <td className="px-4 py-4">
                                                {bid.listing ? (
                                                    <Link
                                                        href={route('admin.listings.show', bid.listing.slug)}
                                                        className="font-semibold text-gray-900 hover:underline block truncate max-w-xs"
                                                    >
                                                        {bid.listing.title}
                                                    </Link>
                                                ) : (
                                                    <span className="text-gray-400">Deleted listing</span>
                                                )}
                                                <div className="text-xs text-gray-400 capitalize">
                                                    Status: {bid.listing?.status || '—'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-xs">
                                                <div className="font-semibold text-gray-900">{bid.user?.name || '—'}</div>
                                                <div className="text-gray-500">{bid.user?.email || '—'}</div>
                                            </td>
                                            <td className="px-4 py-4 font-extrabold text-emerald-700 whitespace-nowrap">
                                                {Number(bid.bid_amount || 0).toLocaleString()} PKR
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-gray-700">
                                                    {bid.bid_source || 'web'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-xs text-gray-500 whitespace-nowrap">
                                                {bid.created_at ? new Date(bid.created_at).toLocaleString() : '—'}
                                            </td>
                                            <td className="px-4 py-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1">
                                                    {canEdit && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(bid)}
                                                            className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                                                            title="Edit Bid"
                                                        >
                                                            <i className="fa-solid fa-pen-to-square" />
                                                        </button>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget(bid)}
                                                            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                                                            title="Delete Bid"
                                                        >
                                                            <i className="fa-solid fa-trash" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <AdminPagination paginator={bids} />
                </div>
            </div>

            {/* Create / Edit Bid Modal */}
            <Dialog open={modalOpen} onClose={() => setModalOpen(false)} className="relative z-50">
                <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <DialogPanel className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-gray-100 space-y-4">
                        <DialogTitle className="text-lg font-bold text-gray-900">
                            {editingBid ? 'Edit Bid' : 'Add New Bid'}
                        </DialogTitle>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    Auction Listing *
                                </label>
                                <select
                                    value={data.listing_id}
                                    onChange={(e) => setData('listing_id', e.target.value)}
                                    required
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"
                                >
                                    <option value="">Select auction...</option>
                                    {auctions.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.title} (Min: {Number(a.minimum_bid || 0).toLocaleString()} PKR)
                                        </option>
                                    ))}
                                </select>
                                {errors.listing_id && <p className="text-xs text-rose-600 mt-1">{errors.listing_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    Bidder Account *
                                </label>
                                <select
                                    value={data.user_id}
                                    onChange={(e) => setData('user_id', e.target.value)}
                                    required
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"
                                >
                                    <option value="">Select user...</option>
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name} ({u.email})
                                        </option>
                                    ))}
                                </select>
                                {errors.user_id && <p className="text-xs text-rose-600 mt-1">{errors.user_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    Bid Amount (PKR) *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={data.bid_amount}
                                    onChange={(e) => setData('bid_amount', e.target.value)}
                                    required
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                />
                                {errors.bid_amount && <p className="text-xs text-rose-600 mt-1">{errors.bid_amount}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1">
                                    Source
                                </label>
                                <select
                                    value={data.bid_source}
                                    onChange={(e) => setData('bid_source', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"
                                >
                                    <option value="admin">admin</option>
                                    <option value="web">web</option>
                                </select>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-xl bg-black px-5 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : editingBid ? 'Update Bid' : 'Create Bid'}
                                </button>
                            </div>
                        </form>
                    </DialogPanel>
                </div>
            </Dialog>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Bid?"
                message={`Are you sure you want to delete this ${Number(deleteTarget?.bid_amount || 0).toLocaleString()} PKR bid by ${deleteTarget?.user?.name || 'user'}?`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </AdminLayout>
    );
}

