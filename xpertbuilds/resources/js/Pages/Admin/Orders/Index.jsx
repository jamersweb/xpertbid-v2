import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

const STATUS_BADGE = {
    pending: 'bg-amber-50 text-amber-700',
    processing: 'bg-blue-50 text-blue-700',
    completed: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-rose-50 text-rose-700',
};

export default function AdminOrdersIndex({ orders, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || 'all');

    const rows = orders?.data || [];

    const applyFilters = (nextSearch = search, nextStatus = status) => {
        router.get(
            route('admin.orders.index'),
            { search: nextSearch, status: nextStatus },
            { preserveState: true, replace: true }
        );
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters(search, status);
    };

    return (
        <AdminLayout title="Orders">
            <Head title="Admin Orders" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-gray-900">Orders</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage customer orders, bank transfer receipts, and fulfillment statuses.
                        </p>
                    </div>
                    <a
                        href={route('admin.orders.export', { status })}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black"
                    >
                        <i className="fa-solid fa-file-csv" />
                        Export CSV
                    </a>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center gap-3">
                    <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[220px] flex gap-2">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search order #, customer name, email..."
                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:ring-0"
                        />
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black cursor-pointer"
                        >
                            Search
                        </button>
                    </form>

                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            applyFilters(search, e.target.value);
                        }}
                        className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700"
                    >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                {/* Table */}
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-sm">
                            <thead className="bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-5 py-3.5 text-left">Order #</th>
                                    <th className="px-5 py-3.5 text-left">Customer</th>
                                    <th className="px-5 py-3.5 text-left">Payment</th>
                                    <th className="px-5 py-3.5 text-left">Total</th>
                                    <th className="px-5 py-3.5 text-left">Status</th>
                                    <th className="px-5 py-3.5 text-left">Date</th>
                                    <th className="px-5 py-3.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">
                                            No orders found.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((order) => (
                                        <tr key={order.id} className="hover:bg-gray-50/60">
                                            <td className="px-5 py-3.5 font-bold text-gray-900">
                                                {order.order_number}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="font-semibold text-gray-900">{order.billing_name}</div>
                                                <div className="text-xs text-gray-500">{order.billing_email}</div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="text-xs font-semibold text-gray-800">
                                                    {order.payment_method === 'bank_transfer' ? 'Bank Transfer' : 'COD'}
                                                </div>
                                                <div className="text-[11px] text-gray-500 capitalize">
                                                    {order.payment_status}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 font-bold text-gray-900">
                                                {Number(order.total || 0).toLocaleString()} PKR
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span
                                                    className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                                                        STATUS_BADGE[order.status] || 'bg-gray-100 text-gray-700'
                                                    }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-xs text-gray-500">
                                                {new Date(order.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <Link
                                                    href={route('admin.orders.show', order.id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-bold hover:bg-black"
                                                >
                                                    View
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {orders?.links && orders.links.length > 3 && (
                        <div className="px-5 py-3 border-t border-gray-100 flex flex-wrap gap-1.5">
                            {orders.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveState
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                                        link.active
                                            ? 'bg-gray-900 text-white'
                                            : link.url
                                            ? 'text-gray-700 hover:bg-gray-100'
                                            : 'text-gray-300 pointer-events-none'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}

