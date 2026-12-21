import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import useCurrency from '@/hooks/useCurrency';

const STATUS_STEPS = ['pending', 'processing', 'shipped', 'completed'];

export default function OrderShow({ order, isGuestView = false }) {
    const { formatPrice } = useCurrency();
    const activeIndex = STATUS_STEPS.indexOf(order.status);

    return (
        <AppLayout title={`Order ${order.order_number}`}>
            <Head title={`Order ${order.order_number}`} />
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
                <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <i className="fa-solid fa-check text-lg" />
                        </div>
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                                Order #{order.order_number}
                            </p>
                            <h1 className="text-xl sm:text-2xl font-extrabold text-[#23262F]">
                                {order.status === 'cancelled'
                                    ? 'Order Cancelled'
                                    : order.status === 'completed'
                                    ? 'Order Delivered & Completed'
                                    : 'Thank you! Your order is confirmed'}
                            </h1>
                            <p className="text-xs text-emerald-800 mt-0.5">
                                Confirmation sent to <span className="font-semibold">{order.billing_email}</span>
                            </p>
                        </div>
                    </div>
                    {isGuestView ? (
                        <Link
                            href={route('orders.track')}
                            className="px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-[#23262F] hover:bg-emerald-100/50 self-start sm:self-center"
                        >
                            Track Another Order
                        </Link>
                    ) : (
                        <Link
                            href={route('orders.index')}
                            className="px-4 py-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-[#23262F] hover:bg-emerald-100/50 self-start sm:self-center"
                        >
                            All My Orders
                        </Link>
                    )}
                </div>

                {/* Progress Bar */}
                {order.status !== 'cancelled' && (
                    <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm">
                        <h2 className="text-sm font-bold text-[#23262F] mb-4">Order Status</h2>
                        <div className="grid grid-cols-4 gap-2">
                            {STATUS_STEPS.map((step, idx) => {
                                const done = activeIndex >= idx;
                                return (
                                    <div key={step} className="space-y-2">
                                        <div
                                            className={`h-2 rounded-full ${
                                                done ? 'bg-[#3B82F6]' : 'bg-gray-100'
                                            }`}
                                        />
                                        <p
                                            className={`text-xs font-bold capitalize ${
                                                done ? 'text-[#23262F]' : 'text-gray-400'
                                            }`}
                                        >
                                            {step}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Items */}
                    <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4">
                        <h2 className="text-base font-bold text-[#23262F]">Items Ordered</h2>
                        <div className="divide-y divide-gray-100">
                            {(order.items || []).map((item) => {
                                const images = Array.isArray(item.listing?.images) ? item.listing.images : [];
                                return (
                                    <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                                        <div className="w-14 h-14 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                                            {images[0] ? (
                                                <img src={images[0]} alt={item.listing?.title} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                    <i className="fa-regular fa-image" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            {item.listing ? (
                                                <Link
                                                    href={route('product.show', item.listing.slug || item.listing_id)}
                                                    className="block text-sm font-bold text-[#23262F] hover:text-[#3B82F6] hover:underline truncate"
                                                >
                                                    {item.listing.title}
                                                </Link>
                                            ) : (
                                                <p className="text-sm font-bold text-[#23262F] truncate">
                                                    Listing
                                                </p>
                                            )}
                                            <p className="text-xs text-[#777E90]">
                                                Qty: {item.quantity} × {formatPrice(item.price)}
                                                {item.variation_name ? ` • ${item.variation_name}` : ''}
                                            </p>
                                        </div>
                                        <p className="text-sm font-extrabold text-[#23262F]">
                                            {formatPrice(item.subtotal)}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="border-t border-gray-100 pt-4 space-y-1.5 text-sm">
                            <div className="flex justify-between text-[#777E90]">
                                <span>Subtotal</span>
                                <span>{formatPrice(order.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-base font-extrabold text-[#23262F]">
                                <span>Total</span>
                                <span>{formatPrice(order.total)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Billing / Shipping / Payment */}
                    <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-5">
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#777E90] mb-1.5">
                                Delivery Details
                            </h3>
                            <p className="text-sm font-bold text-[#23262F]">{order.shipping_name || order.billing_name}</p>
                            <p className="text-xs text-[#777E90] mt-0.5">{order.shipping_phone || order.billing_phone}</p>
                            <p className="text-xs text-[#23262F] mt-1">
                                {order.shipping_address_line1 || order.billing_address_line1}
                                {', '}
                                {order.shipping_city || order.billing_city}
                                {', '}
                                {order.shipping_country || order.billing_country}
                            </p>
                        </div>

                        <div className="border-t border-gray-100 pt-4">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#777E90] mb-1.5">
                                Payment
                            </h3>
                            <p className="text-sm font-bold text-[#23262F]">
                                {order.payment_method === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery'}
                            </p>
                            <p className="text-xs text-[#777E90] capitalize mt-0.5">
                                Payment Status: <span className="font-semibold text-[#23262F]">{order.payment_status}</span>
                            </p>
                            {(order.receipt_image_url || order.receipt_image) && (
                                <a
                                    href={order.receipt_image_url || (order.receipt_image.startsWith('/') ? order.receipt_image : `/${order.receipt_image}`)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-[#3B82F6] hover:underline"
                                >
                                    <i className="fa-regular fa-file-image" />
                                    View Uploaded Receipt
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

