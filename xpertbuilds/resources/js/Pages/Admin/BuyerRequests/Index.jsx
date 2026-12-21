import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import AdminPagination from '@/Components/Admin/AdminPagination';

export default function Index({ buyerRequests, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [deleteTarget, setDeleteTarget] = useState(null);

    const handleFilter = (e) => {
        e.preventDefault();
        router.get(route('admin.buyer-requests.index'), { search, status }, { preserveState: true });
    };

    const handleDelete = () => {
        if (!deleteTarget) return;
        router.delete(route('admin.buyer-requests.destroy', deleteTarget.id), {
            onFinish: () => setDeleteTarget(null),
        });
    };

    const items = buyerRequests?.data || [];

    return (
        <AdminLayout title="Buyer Requests">
            <Head title="Admin · Buyer Requests" />

            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-extrabold text-gray-900">Buyer Requests</h1>
                        <p className="text-sm text-gray-500">Manage reverse marketplace requests across XpertBuilds.</p>
                    </div>
                </div>

                <form onSubmit={handleFilter} className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search title, city, buyer..."
                        className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    />
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    >
                        <option value="">All Statuses</option>
                        <option value="open">Open</option>
                        <option value="fulfilled">Fulfilled</option>
                        <option value="closed">Closed</option>
                    </select>
                    <button type="submit" className="rounded-xl bg-black text-white px-5 py-2 text-sm font-semibold cursor-pointer">
                        Filter
                    </button>
                </form>

                <div className="rounded-2xl bg-white border border-gray-200 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Title</th>
                                <th className="px-4 py-3">Buyer</th>
                                <th className="px-4 py-3">Category</th>
                                <th className="px-4 py-3">Budget</th>
                                <th className="px-4 py-3">Offers</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                                        No buyer requests found.
                                    </td>
                                </tr>
                            ) : (
                                items.map((req) => (
                                    <tr key={req.id} className="hover:bg-gray-50/60">
                                        <td className="px-4 py-3 font-semibold text-gray-900">
                                            <Link href={route('admin.buyer-requests.show', req.id)} className="hover:underline">
                                                {req.title}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">{req.user?.name || '-'}</td>
                                        <td className="px-4 py-3 text-gray-600">{req.category?.name || '-'}</td>
                                        <td className="px-4 py-3 font-semibold">
                                            {req.budget ? `${Number(req.budget).toLocaleString()} PKR` : '-'}
                                        </td>
                                        <td className="px-4 py-3">{req.offers_count || 0}</td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold uppercase text-gray-700">
                                                {req.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                                            <Link
                                                href={route('admin.buyer-requests.show', req.id)}
                                                className="text-xs font-semibold text-blue-600 hover:underline"
                                            >
                                                View
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(req)}
                                                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <AdminPagination paginator={buyerRequests} />
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Buyer Request"
                message={`Delete "${deleteTarget?.title}"?`}
                confirmText="Delete"
                variant="danger"
            />
        </AdminLayout>
    );
}

