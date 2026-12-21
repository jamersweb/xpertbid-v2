import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import AppLayout from '@/Layouts/AppLayout';
import GoogleLocationPicker from '@/Components/GoogleLocationPicker';
import { useCart } from '@/Contexts/CartContext';
import useCurrency from '@/hooks/useCurrency';

export default function CheckoutIndex({ cartItems: serverCartItems = [], isDirectAuction = false, isDirectPromotion = false, prefill = null }) {
    const { items: contextCartItems, clearGuestCart } = useCart();
    const { formatPrice } = useCurrency();

    const items = useMemo(() => {
        if (isDirectAuction || isDirectPromotion || (serverCartItems && serverCartItems.length > 0)) {
            return serverCartItems;
        }
        return contextCartItems || [];
    }, [isDirectAuction, isDirectPromotion, serverCartItems, contextCartItems]);

    const subtotal = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0),
        [items]
    );

    const [form, setForm] = useState({
        billing_name: prefill?.name || '',
        billing_email: prefill?.email || '',
        billing_phone: prefill?.phone || '',
        billing_address_line1: prefill?.address || '',
        billing_address_line2: '',
        billing_city: prefill?.city || '',
        billing_state: prefill?.state || '',
        billing_postal_code: '',
        billing_country: prefill?.country || 'Pakistan',
        same_as_billing: true,
        shipping_name: prefill?.name || '',
        shipping_email: prefill?.email || '',
        shipping_phone: prefill?.phone || '',
        shipping_address_line1: '',
        shipping_address_line2: '',
        shipping_city: '',
        shipping_state: '',
        shipping_postal_code: '',
        shipping_country: 'Pakistan',
        payment_method: 'cod',
        notes: '',
    });

    const [receiptFile, setReceiptFile] = useState(null);
    const [receiptPreview, setReceiptPreview] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    const updateField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (fieldErrors[key]) {
            setFieldErrors((prev) => {
                const copy = { ...prev };
                delete copy[key];
                return copy;
            });
        }
    };

    const handleReceiptChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setReceiptFile(file);
        setReceiptPreview(URL.createObjectURL(file));
        setErrorMsg('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setFieldErrors({});

        if (items.length === 0) {
            setErrorMsg('Your cart is empty.');
            return;
        }
        if (!isDirectPromotion && form.payment_method === 'bank_transfer' && !receiptFile) {
            setErrorMsg('Please upload your bank transfer receipt image before placing the order.');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                ...form,
                items: items.map((i) => ({
                    listing_id: Number(i.listing_id),
                    quantity: Number(i.quantity || 1),
                    variation_name: i.variation_name || null,
                    type: i.type || 'product',
                    duration: i.duration || null,
                })),
            };

            const fd = new FormData();
            fd.append('order_data', JSON.stringify(payload));
            if (receiptFile) {
                fd.append('receipt_image', receiptFile);
            }

            const { data } = await axios.post(route('checkout.process'), fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            if (!isDirectAuction && !isDirectPromotion) {
                clearGuestCart();
            }

            window.location.href = data.redirect_url || route('orders.show', data.order_number);
        } catch (err) {
            const resp = err?.response?.data;
            if (resp?.errors) {
                setFieldErrors(resp.errors);
            }
            setErrorMsg(resp?.message || 'Could not place your order. Please check the form and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppLayout title="Checkout">
            <Head title="Checkout" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F] tracking-tight">
                            {isDirectPromotion
                                ? 'Feature Listing Checkout'
                                : isDirectAuction
                                ? 'Won Auction Checkout'
                                : 'Checkout'}
                        </h1>
                        <p className="text-sm text-[#777E90] mt-1">
                            {isDirectPromotion
                                ? 'Confirm your details to activate your free featured promotion immediately.'
                                : prefill
                                ? 'Review your delivery details and choose your payment method.'
                                : 'Checkout quickly as a guest — we will email you a private tracking link.'}
                        </p>
                    </div>
                    {!isDirectAuction && !isDirectPromotion && (
                        <Link
                            href={route('cart.index')}
                            className="inline-flex items-center gap-2 text-sm font-semibold text-[#3B82F6] hover:underline"
                        >
                            <i className="fa-solid fa-arrow-left text-xs" />
                            Back to Cart
                        </Link>
                    )}
                </div>

                {items.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                        <h2 className="text-xl font-bold text-[#23262F]">Your cart is empty</h2>
                        <p className="text-sm text-[#777E90] mt-2">Add items to your cart before checking out.</p>
                        <Link
                            href={route('marketplace.index')}
                            className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl bg-[#23262F] text-white text-sm font-bold hover:bg-black"
                        >
                            Explore Marketplace
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Left: Billing, Shipping, Payment */}
                        <div className="lg:col-span-8 space-y-6">
                            {errorMsg && (
                                <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700">
                                    {errorMsg}
                                </div>
                            )}

                            {/* Billing Section */}
                            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-5">
                                <h2 className="text-lg font-bold text-[#23262F]">Billing & Contact Information</h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            Full Name *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={form.billing_name}
                                            onChange={(e) => updateField('billing_name', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="e.g. Ali Hassan"
                                        />
                                        {fieldErrors.billing_name && (
                                            <p className="text-xs text-rose-600 mt-1">{fieldErrors.billing_name[0]}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={form.billing_email}
                                            onChange={(e) => updateField('billing_email', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="you@example.com"
                                        />
                                        {fieldErrors.billing_email && (
                                            <p className="text-xs text-rose-600 mt-1">{fieldErrors.billing_email[0]}</p>
                                        )}
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            Phone Number *
                                        </label>
                                        <input
                                            type="tel"
                                            required
                                            value={form.billing_phone}
                                            onChange={(e) => updateField('billing_phone', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="+92 300 1234567"
                                        />
                                        {fieldErrors.billing_phone && (
                                            <p className="text-xs text-rose-600 mt-1">{fieldErrors.billing_phone[0]}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-2">
                                    <GoogleLocationPicker
                                        value={{
                                            address: form.billing_address_line1,
                                            country: form.billing_country,
                                            state: form.billing_state,
                                            city: form.billing_city,
                                        }}
                                        onChange={(loc) => {
                                            setForm((prev) => ({
                                                ...prev,
                                                billing_address_line1: loc.address ?? prev.billing_address_line1,
                                                billing_country: loc.country || prev.billing_country,
                                                billing_state: loc.state ?? prev.billing_state,
                                                billing_city: loc.city ?? prev.billing_city,
                                            }));
                                        }}
                                        error={fieldErrors.billing_address_line1?.[0]}
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            Street Address *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={form.billing_address_line1}
                                            onChange={(e) => updateField('billing_address_line1', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="House #, Street, Sector / Society"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            City *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={form.billing_city}
                                            onChange={(e) => updateField('billing_city', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="Lahore"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            State / Province
                                        </label>
                                        <input
                                            type="text"
                                            value={form.billing_state}
                                            onChange={(e) => updateField('billing_state', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="Punjab"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            Country *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={form.billing_country}
                                            onChange={(e) => updateField('billing_country', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="Pakistan"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                            Postal Code
                                        </label>
                                        <input
                                            type="text"
                                            value={form.billing_postal_code}
                                            onChange={(e) => updateField('billing_postal_code', e.target.value)}
                                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                            placeholder="Optional"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Shipping Section */}
                            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-bold text-[#23262F]">Shipping Address</h2>
                                    <label className="inline-flex items-center gap-2 text-sm font-medium text-[#23262F] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.same_as_billing}
                                            onChange={(e) => updateField('same_as_billing', e.target.checked)}
                                            className="rounded border-gray-300 text-[#3B82F6] focus:ring-[#3B82F6]"
                                        />
                                        <span>Same as billing address</span>
                                    </label>
                                </div>

                                {!form.same_as_billing && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Recipient Name *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={form.shipping_name}
                                                onChange={(e) => updateField('shipping_name', e.target.value)}
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Recipient Phone *
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                value={form.shipping_phone}
                                                onChange={(e) => updateField('shipping_phone', e.target.value)}
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Shipping Street Address *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={form.shipping_address_line1}
                                                onChange={(e) => updateField('shipping_address_line1', e.target.value)}
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                City *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={form.shipping_city}
                                                onChange={(e) => updateField('shipping_city', e.target.value)}
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Country *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={form.shipping_country}
                                                onChange={(e) => updateField('shipping_country', e.target.value)}
                                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Payment Method */}
                            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4">
                                <h2 className="text-lg font-bold text-[#23262F]">Payment Method</h2>

                                {isDirectPromotion && subtotal === 0 ? (
                                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                            <i className="fa-solid fa-star" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-emerald-900">Free Promotion!</p>
                                            <p className="text-xs text-emerald-700">
                                                No payment required — your listing will be featured immediately after confirming.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <button
                                        type="button"
                                        onClick={() => updateField('payment_method', 'cod')}
                                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                                            form.payment_method === 'cod'
                                                ? 'border-[#23262F] bg-slate-50'
                                                : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-sm text-[#23262F]">Cash on Delivery</span>
                                            <i className="fa-solid fa-money-bill-wave text-emerald-600" />
                                        </div>
                                        <p className="text-xs text-[#777E90] mt-1">
                                            Pay with cash when your order arrives.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => updateField('payment_method', 'bank_transfer')}
                                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                                            form.payment_method === 'bank_transfer'
                                                ? 'border-[#23262F] bg-slate-50'
                                                : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-sm text-[#23262F]">Bank Transfer</span>
                                            <i className="fa-solid fa-building-columns text-[#3B82F6]" />
                                        </div>
                                        <p className="text-xs text-[#777E90] mt-1">
                                            Transfer directly & upload payment receipt.
                                        </p>
                                    </button>
                                </div>

                                {form.payment_method === 'bank_transfer' && (
                                    <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-4 space-y-3">
                                        <div className="text-xs text-[#23262F] space-y-1">
                                            <p className="font-bold text-sm">Bank Transfer Details</p>
                                            <p><span className="font-semibold">Bank Name:</span> Bank al habib islamic Dha phase VIII karachi</p>
                                            <p><span className="font-semibold">Account Title:</span> Xpertbid technologies private limited</p>
                                            <p><span className="font-semibold">Account Number:</span> <span className="font-mono font-bold">5054-0081-000892-01</span></p>
                                            <p><span className="font-semibold">Note:</span> Please upload a screenshot or photo of your transfer receipt below.</p>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                                Upload Transfer Receipt *
                                            </label>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleReceiptChange}
                                                className="block w-full text-xs text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#23262F] file:text-white hover:file:bg-black cursor-pointer"
                                            />
                                            {receiptPreview && (
                                                <img
                                                    src={receiptPreview}
                                                    alt="Receipt preview"
                                                    className="mt-3 h-36 rounded-xl border border-gray-200 object-contain bg-white"
                                                />
                                            )}
                                        </div>
                                    </div>
                                )}
                                </>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                        Order Notes (Optional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={form.notes}
                                        onChange={(e) => updateField('notes', e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-[#3B82F6] focus:ring-0"
                                        placeholder="Delivery instructions or site contact..."
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Right: Summary */}
                        <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-100 p-6 shadow-sm sticky top-24 space-y-4">
                            <h2 className="text-lg font-bold text-[#23262F]">Order Summary</h2>

                            <div className="space-y-3 max-h-80 overflow-y-auto pr-1 divide-y divide-gray-100">
                                {items.map((item) => (
                                    <div key={item.id || `${item.listing_id}-${item.variation_name}`} className="pt-3 first:pt-0 flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                                            {item.image ? (
                                                <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                    <i className="fa-regular fa-image text-sm" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold text-[#23262F] truncate">{item.title}</p>
                                            <p className="text-[11px] text-[#777E90]">
                                                Qty: {item.quantity || 1}
                                                {item.variation_name ? ` • ${item.variation_name}` : ''}
                                            </p>
                                        </div>
                                        <p className="text-xs font-bold text-[#23262F] shrink-0">
                                            {formatPrice(Number(item.price || 0) * Number(item.quantity || 1))}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                                <div className="flex justify-between text-[#777E90]">
                                    <span>Subtotal</span>
                                    <span className="font-semibold text-[#23262F]">{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-[#777E90]">
                                    <span>Shipping</span>
                                    <span className="font-semibold text-emerald-600">Free</span>
                                </div>
                                <div className="flex justify-between pt-2 border-t border-gray-100">
                                    <span className="font-bold text-[#23262F]">Total</span>
                                    <span className="text-lg font-extrabold text-[#23262F]">{formatPrice(subtotal)}</span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-3.5 rounded-xl bg-[#23262F] text-white text-sm font-bold hover:bg-black transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {submitting ? (
                                    <>
                                        <i className="fa-solid fa-spinner fa-spin" />
                                        <span>Placing Order...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fa-solid fa-lock text-xs" />
                                        <span>Place Order</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}

