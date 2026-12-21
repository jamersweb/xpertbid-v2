import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

export default function OrderTrack() {
    const { data, setData, post, processing, errors } = useForm({
        order_number: '',
        billing_email: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('orders.track.lookup'));
    };

    return (
        <AppLayout title="Track Order">
            <Head title="Track Order" />
            <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
                <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#3B82F6] flex items-center justify-center mb-4">
                        <i className="fa-solid fa-truck-fast text-xl" />
                    </div>
                    <h1 className="text-2xl font-extrabold text-[#23262F] tracking-tight">
                        Track Your Order
                    </h1>
                    <p className="text-sm text-[#777E90] mt-1">
                        Enter your order number and the email address used at checkout.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                Order Number *
                            </label>
                            <input
                                type="text"
                                required
                                value={data.order_number}
                                onChange={(e) => setData('order_number', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                placeholder="e.g. XB-20261214-ABC123"
                            />
                            {errors.order_number && (
                                <p className="text-xs text-rose-600 mt-1">{errors.order_number}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#23262F] mb-1.5">
                                Billing Email *
                            </label>
                            <input
                                type="email"
                                required
                                value={data.billing_email}
                                onChange={(e) => setData('billing_email', e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-[#3B82F6] focus:ring-0"
                                placeholder="you@example.com"
                            />
                            {errors.billing_email && (
                                <p className="text-xs text-rose-600 mt-1">{errors.billing_email}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full py-3.5 rounded-xl bg-[#23262F] text-white text-sm font-bold hover:bg-black transition-colors disabled:opacity-60 cursor-pointer"
                        >
                            {processing ? 'Checking...' : 'Find Order'}
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}

