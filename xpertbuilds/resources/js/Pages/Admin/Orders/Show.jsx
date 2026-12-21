import React, { useMemo } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function AdminOrderShow({ order }) {
    const { data, setData, patch, processing } = useForm({
        status: order.status || 'pending',
        payment_status: order.payment_status || 'pending',
    });

    const { sellers, sellerCodeByItemId } = useMemo(() => {
        const map = new Map();
        const itemCodes = {};

        (order.items || []).forEach((item) => {
            const seller = item.listing?.user;
            const key = seller?.id ? `seller-${seller.id}` : 'seller-unknown';
            if (!map.has(key)) {
                map.set(key, {
                    code: `S${map.size + 1}`,
                    seller: seller || null,
                    items: [],
                });
            }
            const entry = map.get(key);
            entry.items.push(item);
            itemCodes[item.id] = entry.code;
        });

        return {
            sellers: Array.from(map.values()),
            sellerCodeByItemId: itemCodes,
        };
    }, [order.items]);

    const handleSubmit = (e) => {
        e.preventDefault();
        patch(route('admin.orders.update-status', order.id), {
            preserveScroll: true,
        });
    };

    return (
        <AdminLayout title={`Order ${order.order_number}`}>
            <Head title={`Admin Order ${order.order_number}`} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            href={route('admin.orders.index')}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline mb-1"
                        >
                            <i className="fa-solid fa-arrow-left" />
                            Back to Orders
                        </Link>
                        <h1 className="text-2xl font-extrabold text-gray-900">
                            Order {order.order_number}
                        </h1>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Placed on {new Date(order.created_at).toLocaleString()}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: Items & Addresses */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-bold text-gray-900">Order Items</h2>
                            <div className="divide-y divide-gray-100">
                                {(order.items || []).map((item) => {
                                    const images = Array.isArray(item.listing?.images) ? item.listing.images : [];
                                    return (
                                        <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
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
                                                        className="block text-sm font-bold text-gray-900 hover:text-blue-600 hover:underline truncate"
                                                    >
                                                        {item.listing.title}
                                                    </Link>
                                                ) : (
                                                    <p className="text-sm font-bold text-gray-900 truncate">
                                                        Listing
                                                    </p>
                                                )}
                                                <p className="text-xs text-gray-500">
                                                    Qty: {item.quantity} × {Number(item.price || 0).toLocaleString()} PKR
                                                    {item.variation_name ? ` • ${item.variation_name}` : ''}
                                                    {sellerCodeByItemId[item.id] && (
                                                        <span className="ml-2 inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                                            {sellerCodeByItemId[item.id]}: {item.listing?.user?.name || 'Seller'}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                            <p className="text-sm font-extrabold text-gray-900">
                                                {Number(item.subtotal || 0).toLocaleString()} PKR
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="border-t border-gray-100 pt-4 flex justify-between text-base font-extrabold text-gray-900">
                                <span>Total</span>
                                <span>{Number(order.total || 0).toLocaleString()} PKR</span>
                            </div>
                        </div>

                        {/* Buyer & Sellers Details */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-base font-bold text-gray-900">Buyer &amp; Seller Details</h2>
                                <span className="text-xs font-semibold text-gray-500">
                                    {sellers.length} {sellers.length === 1 ? 'Seller' : 'Sellers'}
                                </span>
                            </div>

                            {/* Buyer Card */}
                            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                        Buyer
                                    </span>
                                    <span className="text-[11px] font-semibold text-blue-700">
                                        {order.user ? `Registered User #${order.user.id}` : 'Guest Checkout'}
                                    </span>
                                </div>
                                <p className="text-sm font-bold text-gray-900 pt-1">
                                    {order.user?.name || order.billing_name}
                                </p>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                                    <span><i className="fa-regular fa-envelope mr-1" />{order.user?.email || order.billing_email}</span>
                                    {(order.user?.phone || order.billing_phone) && (
                                        <span><i className="fa-solid fa-phone mr-1" />{order.user?.phone || order.billing_phone}</span>
                                    )}
                                </div>
                                {(order.user?.address || order.billing_address_line1) && (
                                    <p className="text-xs text-gray-600">
                                        <i className="fa-solid fa-location-dot mr-1 text-blue-600" />
                                        {[
                                            order.user?.address || order.billing_address_line1,
                                            order.user?.city || order.billing_city,
                                            order.user?.country || order.billing_country,
                                        ]
                                            .filter(Boolean)
                                            .join(', ')}
                                    </p>
                                )}
                            </div>

                            {/* Sellers Cards (S1, S2, ...) */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                    Sellers ({sellers.length})
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {sellers.map(({ code, seller, items }) => (
                                        <div
                                            key={code}
                                            className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-2"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="inline-flex items-center rounded-full bg-gray-900 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                                                    {code}
                                                </span>
                                                <span className="text-[11px] font-semibold text-gray-500">
                                                    {items.length} {items.length === 1 ? 'item' : 'items'}
                                                </span>
                                            </div>
                                            {seller ? (
                                                <div className="space-y-1">
                                                    <p className="text-sm font-bold text-gray-900">{seller.name}</p>
                                                    {seller.email && (
                                                        <p className="text-xs text-gray-600">{seller.email}</p>
                                                    )}
                                                    {seller.phone && (
                                                        <p className="text-xs text-gray-600">{seller.phone}</p>
                                                    )}
                                                    {(seller.address || seller.city || seller.country) && (
                                                        <p className="text-xs text-gray-600">
                                                            {[seller.address, seller.city, seller.country]
                                                                .filter(Boolean)
                                                                .join(', ')}
                                                        </p>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-xs text-gray-500">Seller info unavailable</p>
                                            )}
                                            <div className="border-t border-gray-200/80 pt-2 space-y-1">
                                                {items.map((it) => (
                                                    <p key={it.id} className="text-[11px] text-gray-600 truncate">
                                                        • {it.listing?.title || 'Listing'} (×{it.quantity})
                                                    </p>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-1.5">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                                    Billing Details
                                </h3>
                                <p className="text-sm font-bold text-gray-900">{order.billing_name}</p>
                                <p className="text-xs text-gray-600">{order.billing_email}</p>
                                <p className="text-xs text-gray-600">{order.billing_phone}</p>
                                <p className="text-xs text-gray-700 pt-1">
                                    {order.billing_address_line1}, {order.billing_city}, {order.billing_country}
                                </p>
                            </div>

                            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-1.5">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                                    Shipping Details
                                </h3>
                                <p className="text-sm font-bold text-gray-900">{order.shipping_name || order.billing_name}</p>
                                <p className="text-xs text-gray-600">{order.shipping_phone || order.billing_phone}</p>
                                <p className="text-xs text-gray-700 pt-1">
                                    {order.shipping_address_line1 || order.billing_address_line1},{' '}
                                    {order.shipping_city || order.billing_city},{' '}
                                    {order.shipping_country || order.billing_country}
                                </p>
                                {order.notes && (
                                    <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2 mt-2">
                                        Note: {order.notes}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Status & Payment Receipt */}
                    <div className="space-y-6">
                        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-bold text-gray-900">Update Order</h2>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    Order Status
                                </label>
                                <select
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                >
                                    <option value="pending">Pending</option>
                                    <option value="processing">Processing</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    Payment Status
                                </label>
                                <select
                                    value={data.payment_status}
                                    onChange={(e) => setData('payment_status', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                >
                                    <option value="pending">Pending</option>
                                    <option value="paid">Paid</option>
                                    <option value="approved">Approved</option>
                                    <option value="declined">Declined</option>
                                    <option value="failed">Failed</option>
                                </select>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full py-3 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black disabled:opacity-60 cursor-pointer"
                            >
                                {processing ? 'Saving...' : 'Save Status'}
                            </button>
                        </form>

                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
                            <h2 className="text-base font-bold text-gray-900">Payment Receipt</h2>
                            <p className="text-xs text-gray-600">
                                Method:{' '}
                                <span className="font-bold text-gray-900">
                                    {order.payment_method === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery'}
                                </span>
                            </p>
                            {(order.receipt_image_url || order.receipt_image) ? (
                                <a
                                    href={order.receipt_image_url || (order.receipt_image.startsWith('/') ? order.receipt_image : `/${order.receipt_image}`)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block"
                                >
                                    <img
                                        src={order.receipt_image_url || (order.receipt_image.startsWith('/') ? order.receipt_image : `/${order.receipt_image}`)}
                                        alt="Payment Receipt"
                                        className="w-full rounded-xl border border-gray-200 object-contain max-h-64 bg-gray-50"
                                    />
                                </a>
                            ) : (
                                <p className="text-xs text-gray-400">No receipt uploaded.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

