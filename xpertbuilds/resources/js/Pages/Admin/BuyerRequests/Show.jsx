import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function Show({ buyerRequest }) {
    const offers = buyerRequest?.offers || [];

    return (
        <AdminLayout title={`Request #${buyerRequest.id}`}>
            <Head title={`Admin · ${buyerRequest.title}`} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <Link href={route('admin.buyer-requests.index')} className="text-xs font-semibold text-gray-500 hover:underline">
                            &larr; Back to Buyer Requests
                        </Link>
                        <h1 className="text-2xl font-extrabold text-gray-900 mt-1">{buyerRequest.title}</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        {buyerRequest.status === 'open' && (
                            <button
                                type="button"
                                onClick={() => router.post(route('admin.buyer-requests.close', buyerRequest.id))}
                                className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                            >
                                Close Request
                            </button>
                        )}
                        <a
                            href={route('buyer-requests.show', buyerRequest.slug)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-800"
                        >
                            Public View
                        </a>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 rounded-2xl bg-white border border-gray-200 p-5 space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                            <div>
                                <div className="text-xs text-gray-400">Status</div>
                                <div className="font-bold uppercase">{buyerRequest.status}</div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-400">Budget</div>
                                <div className="font-bold">
                                    {buyerRequest.budget ? `${Number(buyerRequest.budget).toLocaleString()} PKR` : '-'}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-400">Location</div>
                                <div className="font-semibold">{buyerRequest.location_label || buyerRequest.city || '-'}</div>
                            </div>
                        </div>

                        {buyerRequest.description && (
                            <div className="pt-3 border-t border-gray-100">
                                <div className="text-xs font-bold uppercase text-gray-400 mb-2">Description</div>
                                <div
                                    className="prose prose-sm max-w-none text-gray-700"
                                    dangerouslySetInnerHTML={{ __html: buyerRequest.description }}
                                />
                            </div>
                        )}
                    </div>

                    <div className="rounded-2xl bg-white border border-gray-200 p-5 space-y-2">
                        <div className="text-xs font-bold uppercase text-gray-400">Buyer Details</div>
                        <div className="font-bold text-gray-900">{buyerRequest.user?.name}</div>
                        <div className="text-xs text-gray-600">{buyerRequest.user?.email}</div>
                        <div className="text-xs text-gray-600">{buyerRequest.user?.phone || '-'}</div>
                    </div>
                </div>

                <div className="rounded-2xl bg-white border border-gray-200 overflow-x-auto">
                    <div className="px-5 py-3.5 border-b border-gray-200 font-bold text-gray-900">
                        Offers ({offers.length})
                    </div>
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Seller</th>
                                <th className="px-4 py-3">Price</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Message</th>
                                <th className="px-4 py-3 text-right">Chat</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {offers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                                        No offers yet.
                                    </td>
                                </tr>
                            ) : (
                                offers.map((offer) => (
                                    <tr key={offer.id}>
                                        <td className="px-4 py-3 font-semibold">{offer.seller?.name || '-'}</td>
                                        <td className="px-4 py-3 font-bold">{Number(offer.price).toLocaleString()} PKR</td>
                                        <td className="px-4 py-3 uppercase text-xs font-bold">{offer.status}</td>
                                        <td className="px-4 py-3 text-gray-600 max-w-md truncate">{offer.message || '-'}</td>
                                        <td className="px-4 py-3 text-right">
                                            {offer.conversation_id ? (
                                                <Link
                                                    href={`${route('admin.chat.index')}?conversation_id=${offer.conversation_id}`}
                                                    className="text-xs font-bold text-blue-600 hover:underline"
                                                >
                                                    View Chat
                                                </Link>
                                            ) : (
                                                <span className="text-xs text-gray-400">-</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}

