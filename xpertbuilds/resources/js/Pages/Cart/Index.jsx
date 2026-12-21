import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useCart } from '@/Contexts/CartContext';
import useCurrency from '@/hooks/useCurrency';

export default function CartIndex() {
    const { items: cartItems, updateQuantity, removeFromCart, subtotal: totalAmount, loading } = useCart();
    const { formatPrice } = useCurrency();
    const [busyId, setBusyId] = useState(null);

    const handleQtyChange = async (item, nextQty) => {
        if (nextQty < 1) return;
        if (item.stock && nextQty > item.stock) return;
        setBusyId(item.id);
        await updateQuantity(item.id, nextQty);
        setBusyId(null);
    };
    a
    const handleRemove = async (item) => {
        setBusyId(item.id);
        await removeFromCart(item.id);
        setBusyId(null);
    };

    return (
        <AppLayout title="Shopping Cart">
            <Head title="Shopping Cart" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F] tracking-tight">
                            Shopping Cart
                        </h1>
                        <p className="text-sm text-[#777E90] mt-1">
                            Review your items before proceeding to checkout.
                        </p>
                    </div>
                    <Link
                        href={route('marketplace.index')}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#3B82F6] hover:underline"
                    >
                        <i className="fa-solid fa-arrow-left text-xs" />
                        Continue Shopping
                    </Link>
                </div>

                {cartItems.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                            <i className="fa-solid fa-cart-shopping text-2xl" />
                        </div>
                        <h2 className="text-xl font-bold text-[#23262F]">Your cart is empty</h2>
                        <p className="text-sm text-[#777E90] mt-2 max-w-md mx-auto">
                            Explore the marketplace to add construction materials, equipment, and home renovation products to your cart.
                        </p>
                        <Link
                            href={route('marketplace.index')}
                            className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl bg-[#23262F] text-white text-sm font-bold hover:bg-black transition-colors"
                        >
                            Browse Marketplace
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Cart Items */}
                        <div className="lg:col-span-8 space-y-4">
                            {cartItems.map((item) => {
                                const unitPrice = Number(item.price || 0);
                                const qty = Number(item.quantity || 1);
                                const lineTotal = unitPrice * qty;
                                const maxStock = Number(item.stock || 99);
                                const isBusy = busyId === item.id || loading;

                                return (
                                    <div
                                        key={item.id}
                                        className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-sm"
                                    >
                                        <Link
                                            href={route('product.show', item.slug || item.listing_id)}
                                            className="w-24 h-24 rounded-xl bg-gray-100 overflow-hidden shrink-0"
                                        >
                                            {item.image ? (
                                                <img
                                                    src={item.image}
                                                    alt={item.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                    <i className="fa-regular fa-image text-2xl" />
                                                </div>
                                            )}
                                        </Link>

                                        <div className="flex-1 min-w-0">
                                            <Link
                                                href={route('product.show', item.slug || item.listing_id)}
                                                className="text-base font-bold text-[#23262F] hover:text-[#3B82F6] transition-colors line-clamp-2"
                                            >
                                                {item.title}
                                            </Link>
                                            {item.variation_name && (
                                                <p className="text-xs font-medium text-[#777E90] mt-1">
                                                    Option: <span className="text-[#23262F]">{item.variation_name}</span>
                                                </p>
                                            )}
                                            <p className="text-sm font-bold text-[#23262F] mt-2">
                                                {formatPrice(unitPrice)}
                                                {item.stock !== undefined && item.stock !== null && (
                                                    <span className="ml-2 text-xs font-medium text-[#777E90]">
                                                        ({maxStock} available)
                                                    </span>
                                                )}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between w-full sm:w-auto gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                                            {item.type === 'auction' ? (
                                                <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                                                    Won Auction (Qty: 1)
                                                </span>
                                            ) : (
                                                <div className="inline-flex items-center border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy || qty <= 1}
                                                        onClick={() => handleQtyChange(item, qty - 1)}
                                                        className="w-9 h-9 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                                                        aria-label="Decrease quantity"
                                                    >
                                                        <i className="fa-solid fa-minus text-xs" />
                                                    </button>
                                                    <span className="w-10 text-center text-sm font-bold text-[#23262F]">
                                                        {qty}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy || qty >= maxStock}
                                                        onClick={() => handleQtyChange(item, qty + 1)}
                                                        className="w-9 h-9 flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                                                        aria-label="Increase quantity"
                                                    >
                                                        <i className="fa-solid fa-plus text-xs" />
                                                    </button>
                                                </div>
                                            )}

                                            <div className="text-right min-w-[96px]">
                                                <p className="text-sm font-extrabold text-[#23262F]">
                                                    {formatPrice(lineTotal)}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleRemove(item)}
                                                className="p-2 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                                aria-label="Remove item"
                                            >
                                                <i className="fa-regular fa-trash-can" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Order Summary */}
                        <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-100 p-6 shadow-sm sticky top-24">
                            <h2 className="text-lg font-bold text-[#23262F] mb-4">Order Summary</h2>
                            <div className="space-y-3 text-sm border-b border-gray-100 pb-4">
                                <div className="flex items-center justify-between text-[#777E90]">
                                    <span>Items ({cartItems.reduce((s, i) => s + Number(i.quantity || 1), 0)})</span>
                                    <span className="font-semibold text-[#23262F]">{formatPrice(totalAmount)}</span>
                                </div>
                                <div className="flex items-center justify-between text-[#777E90]">
                                    <span>Shipping</span>
                                    <span className="font-semibold text-emerald-600">Free / Included</span>
                                </div>
                            </div>
                            <div className="flex items-center justify-between py-4">
                                <span className="text-base font-bold text-[#23262F]">Total</span>
                                <span className="text-xl font-extrabold text-[#23262F]">{formatPrice(totalAmount)}</span>
                            </div>

                            <button
                                type="button"
                                onClick={() => router.visit(route('checkout.index'))}
                                className="w-full py-3.5 rounded-xl bg-[#23262F] text-white text-sm font-bold hover:bg-black transition-colors flex items-center justify-center gap-2"
                            >
                                <span>Proceed to Checkout</span>
                                <i className="fa-solid fa-arrow-right text-xs" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

