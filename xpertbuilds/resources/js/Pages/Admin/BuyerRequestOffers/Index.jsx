import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import AdminPagination from '@/Components/Admin/AdminPagination';

export default function Index({ offers, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const items = offers?.data || [];

    const handleFilter = (e) => {
        e.preventDefault();
        router.get(route('admin.buyer-request-offers.index'), { search, status }, { preserveState: true });
    };

    return (
        <AdminLayout title="Request Offers">
            <Head title="Admin · Request Offers" />

            <div className="space-y-5">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Buyer Request Offers</h1>
                    <p className="text-sm text-gray-500">All quotes submitted by sellers on buyer requests.</p>
                </div>

                <form onSubmit={handleFilter} className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search seller, request title, message..."
                        className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    />
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    >
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                        <option value="withdrawn">Withdrawn</option>
                    </select>
                    <button type="submit" className="rounded-xl bg-black text-white px-5 py-2 text-sm font-semibold cursor-pointer">
                        Filter
                    </button>
                </form>

                <div className="rounded-2xl bg-white border border-gray-200 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Request</th>
                                <th className="px-4 py-3">Seller</th>
                                <th className="px-4 py-3">Price</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Message</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                                        No offers found.
                                    </td>
                                </tr>
                            ) : (
                                items.map((offer) => (
                                    <tr key={offer.id}>
                                        <td className="px-4 py-3 font-semibold text-gray-900">
                                            {offer.buyer_request ? (
                                                <Link
                                                    href={route('admin.buyer-requests.show', offer.buyer_request.id)}
                                                    className="hover:underline text-blue-600"
                                                >
                                                    {offer.buyer_request.title}
                                                </Link>
                                            ) : (
                                                '-'
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">{offer.seller?.name || '-'}</td>
                                        <td className="px-4 py-3 font-bold">{Number(offer.price).toLocaleString()} PKR</td>
                                        <td className="px-4 py-3 uppercase text-xs font-bold">{offer.status}</td>
                                        <td className="px-4 py-3 text-gray-600 max-w-md truncate">{offer.message || '-'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <AdminPagination paginator={offers} />
            </div>
        </AdminLayout>
    );
}

