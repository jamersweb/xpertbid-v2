import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import ConfirmModal from '@/Components/ConfirmModal';

const STATUS_STYLES = {
    open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    fulfilled: 'bg-blue-50 text-blue-700 border-blue-200',
    closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function Index({ buyerRequests = [] }) {
    const [tab, setTab] = useState('all');
    const [search, setSearch] = useState('');
    const [closeTarget, setCloseTarget] = useState(null);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return buyerRequests.filter((req) => {
            if (tab === 'open' && req.status !== 'open') return false;
            if (tab === 'pending_offers' && Number(req.pending_offers_count || 0) === 0) return false;
            if (tab === 'archive' && req.status === 'open') return false;
            if (q) {
                const hay = `${req.title} ${req.category?.name || ''} ${req.city || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [buyerRequests, tab, search]);

    const handleConfirmClose = () => {
        if (!closeTarget) return;
        router.post(
            route('buyer-requests.close', closeTarget.slug),
            {},
            {
                preserveScroll: true,
                onFinish: () => setCloseTarget(null),
            }
        );
    };

    return (
        <AppLayout title="My Buyer Requests">
            <Head title="My Buyer Requests | XpertBuilds" />

            <div className="bg-[#F7F8F9] min-h-screen py-8">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F]">My Buyer Requests</h1>
                            <p className="text-sm text-slate-500 mt-0.5">
                                Manage your posted requirements and compare offers from sellers.
                            </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <Link
                                href={route('seller.buyer-requests.browse')}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#23262F] hover:bg-slate-50"
                            >
                                Browse Leads
                            </Link>
                            <Link
                                href={route('buyer-requests.create')}
                                className="rounded-xl bg-[#23262F] hover:bg-black text-white px-4 py-2.5 text-xs sm:text-sm font-bold"
                            >
                                + Post Request
                            </Link>
                        </div>
                    </div>

                    {/* Filter & Tabs Bar */}
                    <div className="rounded-2xl bg-white border border-[#ECEFF2] p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5 bg-[#F1F5F9] p-1 rounded-xl">
                            {[
                                { key: 'all', label: 'All Requests' },
                                { key: 'open', label: 'Open' },
                                { key: 'pending_offers', label: 'With Pending Offers' },
                                { key: 'archive', label: 'Archive / Closed' },
                            ].map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setTab(t.key)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        tab === t.key ? 'bg-[#23262F] text-white' : 'text-slate-600 hover:text-[#23262F]'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search your requests..."
                            className="w-full md:w-64 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                        />
                    </div>

                    {filtered.length === 0 ? (
                        <div className="rounded-2xl bg-white border border-[#ECEFF2] py-14 px-4 text-center">
                            <i className="fa-regular fa-clipboard text-4xl text-slate-300 mb-3" />
                            <h3 className="text-lg font-bold text-[#23262F]">No Buyer Requests Found</h3>
                            <p className="text-sm text-slate-500 mt-1 mb-5">
                                Post your first requirement to receive quotes from builders and suppliers.
                            </p>
                            <Link
                                href={route('buyer-requests.create')}
                                className="inline-flex rounded-xl bg-[#23262F] hover:bg-black text-white px-5 py-2.5 text-sm font-bold"
                            >
                                Post Buyer Request
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filtered.map((req) => {
                                const thumb = req.images?.[0]?.url || null;
                                return (
                                    <div
                                        key={req.id}
                                        className="rounded-2xl bg-white border border-[#ECEFF2] p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div className="flex items-start gap-3.5 min-w-0">
                                            <Link
                                                href={route('buyer-requests.show', req.slug)}
                                                className="h-16 w-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200"
                                            >
                                                {thumb ? (
                                                    <img src={thumb} alt={req.title} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                        <i className="fa-regular fa-image text-xl" />
                                                    </div>
                                                )}
                                            </Link>

                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span
                                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                                            STATUS_STYLES[req.status] || STATUS_STYLES.open
                                                        }`}
                                                    >
                                                        {req.status}
                                                    </span>
                                                    {req.category?.name && (
                                                        <span className="text-xs font-medium text-slate-500">
                                                            {req.category.name}
                                                        </span>
                                                    )}
                                                </div>

                                                <Link
                                                    href={route('buyer-requests.show', req.slug)}
                                                    className="block text-base font-bold text-[#23262F] hover:text-[#43ACE9] truncate"
                                                >
                                                    {req.title}
                                                </Link>

                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                                    <span>
                                                        <strong className="text-[#23262F]">{req.offers_count || 0}</strong> offers
                                                        {req.pending_offers_count > 0 && (
                                                            <span className="ml-1 text-amber-600 font-semibold">
                                                                ({req.pending_offers_count} pending)
                                                            </span>
                                                        )}
                                                    </span>
                                                    {req.budget && (
                                                        <span>
                                                            Budget:{' '}
                                                            <strong className="text-[#23262F]">
                                                                {Number(req.budget).toLocaleString()} PKR
                                                            </strong>
                                                        </span>
                                                    )}
                                                    {(req.city || req.country) && (
                                                        <span>
                                                            <i className="fa-solid fa-location-dot mr-1 text-slate-400" />
                                                            {[req.city, req.country].filter(Boolean).join(', ')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            <Link
                                                href={route('buyer-requests.show', req.slug)}
                                                className="rounded-xl bg-[#23262F] hover:bg-black text-white px-4 py-2 text-xs font-semibold"
                                            >
                                                View Offers
                                            </Link>
                                            {req.status !== 'fulfilled' && (
                                                <Link
                                                    href={route('buyer-requests.edit', req.slug)}
                                                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#23262F] px-3.5 py-2 text-xs font-semibold"
                                                >
                                                    Edit
                                                </Link>
                                            )}
                                            {req.status === 'open' && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCloseTarget(req)}
                                                    className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
                                                >
                                                    Close
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            <ConfirmModal
                open={Boolean(closeTarget)}
                onCancel={() => setCloseTarget(null)}
                onConfirm={handleConfirmClose}
                title="Close Buyer Request"
                message={`Are you sure you want to close "${closeTarget?.title}"? Pending offers will no longer be accepted.`}
                confirmText="Close Request"
                variant="danger"
            />
        </AppLayout>
    );
}

