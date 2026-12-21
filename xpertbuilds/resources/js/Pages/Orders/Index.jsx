import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';

const STATUS_BADGE = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    processing: 'bg-blue-50 text-blue-700 border-blue-200',
    shipped: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function OrdersIndex({ orders }) {
    const { formatPrice } = useCurrency();
    const list = orders?.data || [];

    return (
        <AppLayout title="My Orders">
            <Head title="My Orders" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F] tracking-tight">
                            My Orders
                        </h1>
                        <p className="text-sm text-[#777E90] mt-1">
                            Track status and view receipts for your orders.
                        </p>
                    </div>
                    <Link
                        href={route('orders.track')}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-[#23262F] hover:bg-gray-50"
                    >
                        <i className="fa-solid fa-magnifying-glass" />
                        Track Any Order
                    </Link>
                </div>

                {list.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                            <i className="fa-solid fa-box-open text-2xl" />
                        </div>
                        <h2 className="text-xl font-bold text-[#23262F]">No orders yet</h2>
                        <p className="text-sm text-[#777E90] mt-2">
                            When you place an order or checkout a won auction, it will appear here.
                        </p>
                        <Link
                            href={route('marketplace.index')}
                            className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl bg-[#23262F] text-white text-sm font-bold hover:bg-black"
                        >
                            Browse Marketplace
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {list.map((order) => (
                            <div
                                key={order.id}
                                className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="text-base font-extrabold text-[#23262F]">
                                            {order.order_number}
                                        </span>
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                                                STATUS_BADGE[order.status] || 'bg-gray-100 text-gray-700 border-gray-200'
                                            }`}
                                        >
                                            {order.status}
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                                            {order.payment_method === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#777E90]">
                                        Placed on {new Date(order.created_at).toLocaleDateString()} •{' '}
                                        {order.items?.length || 0} item(s)
                                    </p>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-5">
                                    <div className="text-left sm:text-right">
                                        <p className="text-[11px] text-[#777E90]">Total</p>
                                        <p className="text-base font-extrabold text-[#23262F]">
                                            {formatPrice(order.total)}
                                        </p>
                                    </div>
                                    <Link
                                        href={route('orders.show', order.order_number)}
                                        className="px-4 py-2.5 rounded-xl bg-[#23262F] text-white text-xs font-bold hover:bg-black transition-colors"
                                    >
                                        View Order
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

