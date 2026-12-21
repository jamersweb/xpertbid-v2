import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import AdminPagination from '@/Components/Admin/AdminPagination';

export default function Index({ logs, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [channel, setChannel] = useState(filters.channel || '');
    const [status, setStatus] = useState(filters.status || '');
    const items = logs?.data || [];

    const handleFilter = (e) => {
        e.preventDefault();
        router.get(route('admin.buyer-request-alerts.index'), { search, channel, status }, { preserveState: true });
    };

    return (
        <AdminLayout title="Request Alerts">
            <Head title="Admin · Request Alert Logs" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-extrabold text-gray-900">Buyer Request Alert Logs</h1>
                        <p className="text-sm text-gray-500">Delivery logs for matched lead alerts and offer notifications.</p>
                    </div>
                    <a
                        href={`${route('admin.buyer-request-alerts.export')}?channel=${encodeURIComponent(channel)}&status=${encodeURIComponent(status)}`}
                        className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50"
                    >
                        Export CSV
                    </a>
                </div>

                <form onSubmit={handleFilter} className="rounded-2xl bg-white border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search recipient, email, alert key..."
                        className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    />
                    <select
                        value={channel}
                        onChange={(e) => setChannel(e.target.value)}
                        className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    >
                        <option value="">All Channels</option>
                        <option value="email">Email</option>
                        <option value="whatsapp">WhatsApp</option>
                    </select>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                    >
                        <option value="">All Statuses</option>
                        <option value="sent">Sent</option>
                        <option value="failed">Failed</option>
                        <option value="skipped">Skipped</option>
                    </select>
                    <button type="submit" className="rounded-xl bg-black text-white px-5 py-2 text-sm font-semibold cursor-pointer">
                        Filter
                    </button>
                </form>

                <div className="rounded-2xl bg-white border border-gray-200 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Channel</th>
                                <th className="px-4 py-3">Event</th>
                                <th className="px-4 py-3">Recipient</th>
                                <th className="px-4 py-3">Destination</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                                        No alert logs yet.
                                    </td>
                                </tr>
                            ) : (
                                items.map((log) => (
                                    <tr key={log.id}>
                                        <td className="px-4 py-3 uppercase text-xs font-bold">{log.channel}</td>
                                        <td className="px-4 py-3 text-xs font-semibold text-gray-700">{log.alert_key}</td>
                                        <td className="px-4 py-3 text-gray-700">{log.user?.name || '-'}</td>
                                        <td className="px-4 py-3 text-xs text-gray-600">{log.destination || '-'}</td>
                                        <td className="px-4 py-3 uppercase text-xs font-bold">{log.status}</td>
                                        <td className="px-4 py-3 text-right">
                                            <Link
                                                href={route('admin.buyer-request-alerts.show', log.id)}
                                                className="text-xs font-semibold text-blue-600 hover:underline"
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
                <AdminPagination paginator={logs} />
            </div>
        </AdminLayout>
    );
}

