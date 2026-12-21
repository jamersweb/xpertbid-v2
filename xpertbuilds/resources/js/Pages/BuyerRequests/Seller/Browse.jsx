import React, { useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import UserAvatar from '@/Components/UserAvatar';
import useCurrency from '@/hooks/useCurrency';

export default function Browse({ leads = [] }) {
    const { auth } = usePage().props;
    const currentUser = auth?.user;
    const { formatPrice } = useCurrency();

    const [tab, setTab] = useState('all');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('latest');

    const counts = useMemo(() => {
        const all = leads.length;
        const available = leads.filter((l) => !l.my_offer).length;
        const offered = leads.filter((l) => Boolean(l.my_offer)).length;
        return { all, available, offered };
    }, [leads]);

    const spotlightLeads = useMemo(() => {
        const open = leads.filter(
            (l) => !l.my_offer && (!currentUser || Number(l.user_id || l.user?.id) !== Number(currentUser.id))
        );
        const pool = open.length ? open : leads;
        return pool.slice(0, 3);
    }, [leads, currentUser]);

    const scrollToLeads = (nextTab) => {
        if (nextTab) setTab(nextTab);
        window.requestAnimationFrame(() => {
            document.getElementById('seller-leads-board')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        });
    };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        const items = leads.filter((lead) => {
            if (tab === 'open_to_offer' && lead.my_offer) return false;
            if (tab === 'my_offers' && !lead.my_offer) return false;
            if (q) {
                const hay = `${lead.title} ${lead.category?.name || ''} ${lead.city || ''} ${lead.country || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (sort === 'budget_high') {
            return [...items].sort((a, b) => Number(b.budget || 0) - Number(a.budget || 0));
        }
        if (sort === 'budget_low') {
            return [...items].sort((a, b) => Number(a.budget || 0) - Number(b.budget || 0));
        }
        return items;
    }, [leads, tab, search, sort]);

    return (
        <AppLayout title="Buyer Request Leads">
            <Head title="Reverse Marketplace Leads | XpertBuilds" />

            <div className="bg-[#F7F8F9] min-h-screen py-8">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
                    {/* Split Hero Banner matching xpertbid-v2 */}
                    <section className="relative overflow-hidden rounded-2xl sm:rounded-[1.75rem]">
                        <div className="pointer-events-none absolute inset-0 bg-[#1a2b4b]" />
                        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] bg-[#43ACE9] lg:block lg:[clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)]" />
                        <div
                            className="pointer-events-none absolute inset-0 opacity-[0.07]"
                            style={{
                                backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
                                backgroundSize: '18px 18px',
                            }}
                        />
                        <div className="pointer-events-none absolute -left-6 top-1/2 hidden -translate-y-1/2 select-none text-[7.5rem] font-black leading-none tracking-tighter text-white/[0.04] lg:block lg:text-[9.5rem]">
                            XB
                        </div>

                        <div className="relative flex flex-col lg:grid lg:grid-cols-[1.05fr_0.95fr]">
                            {/* Left Copy & Stats */}
                            <div className="relative z-20 flex flex-col justify-between px-4 py-6 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
                                <div>
                                    <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#43ACE9] sm:text-[11px] sm:tracking-[0.18em]">
                                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#43ACE9]" />
                                        Live buyer requests
                                    </div>
                                    <h1 className="mt-2.5 max-w-md text-[1.45rem] font-bold leading-[1.18] tracking-tight text-white sm:mt-3 sm:text-3xl lg:text-[2.35rem] lg:leading-[1.15]">
                                        Turn real buyer requests
                                        <span className="mt-0.5 block text-[#43ACE9] sm:mt-1">into closed deals</span>
                                    </h1>
                                    <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-slate-300 sm:mt-3 sm:text-[15px]">
                                        Buyers post what they need across properties, home renovation, and building supplies. Submit your best offer and grow your sales.
                                    </p>
                                </div>

                                <div className="mt-5 flex flex-col gap-3 sm:mt-8 sm:gap-4">
                                    <div className="inline-grid max-w-full grid-cols-3 gap-2 sm:inline-flex sm:items-end sm:gap-7">
                                        <div className="min-w-0 text-center sm:text-left">
                                            <div className="text-xl font-bold tabular-nums text-white sm:text-3xl">
                                                {currentUser ? counts.available : counts.all}
                                            </div>
                                            <div className="mt-0.5 text-[9px] font-medium uppercase leading-tight tracking-wider text-slate-400 sm:text-[11px]">
                                                {currentUser ? 'Open to offer' : 'Open leads'}
                                            </div>
                                        </div>
                                        {currentUser && (
                                            <>
                                                <div className="hidden h-8 w-px shrink-0 bg-white/15 sm:block" />
                                                <div className="min-w-0 text-center sm:text-left">
                                                    <div className="text-xl font-bold tabular-nums text-white sm:text-3xl">
                                                        {counts.offered}
                                                    </div>
                                                    <div className="mt-0.5 text-[9px] font-medium uppercase leading-tight tracking-wider text-slate-400 sm:text-[11px]">
                                                        Your offers
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                        <div className="hidden h-8 w-px shrink-0 bg-white/15 sm:block" />
                                        <div className="min-w-0 text-center sm:text-left">
                                            <div className="text-xl font-bold tabular-nums text-white sm:text-3xl">
                                                {counts.all}
                                            </div>
                                            <div className="mt-0.5 text-[9px] font-medium uppercase leading-tight tracking-wider text-slate-400 sm:text-[11px]">
                                                Total
                                            </div>
                                        </div>
                                    </div>

                                    <div className="relative z-20 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                                        {counts.all > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => scrollToLeads(currentUser ? 'open_to_offer' : 'all')}
                                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#43ACE9] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(67,172,233,0.45)] transition hover:bg-[#35a0df] sm:w-auto"
                                            >
                                                <i className="fa-solid fa-arrow-trend-up text-xs" />
                                                Browse open leads
                                            </button>
                                        )}
                                        {currentUser && (
                                            <Link
                                                href={route('seller.buyer-request-preferences.edit')}
                                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white no-underline transition hover:bg-white/10 sm:w-auto"
                                            >
                                                <i className="fa-regular fa-bell text-xs" />
                                                Alert Preferences
                                            </Link>
                                        )}
                                        <Link
                                            href={currentUser ? route('buyer-requests.create') : '#'}
                                            onClick={(e) => {
                                                if (!currentUser) {
                                                    e.preventDefault();
                                                    window.dispatchEvent(new CustomEvent('xb-open-auth', { detail: 'login' }));
                                                }
                                            }}
                                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white no-underline transition hover:bg-white/10 sm:w-auto"
                                        >
                                            <i className="fa-solid fa-plus text-xs" />
                                            Post a Request
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            {/* Right Live Lead Stack */}
                            <div className="relative z-10 bg-[#43ACE9] px-4 pb-5 pt-4 sm:px-8 sm:pb-8 sm:pt-5 lg:flex lg:items-center lg:justify-end lg:bg-transparent lg:py-10 lg:pl-16 lg:pr-10 xl:pr-12">
                                <div className="relative mx-auto w-full max-w-sm lg:mx-0">
                                    <div className="pointer-events-none absolute -inset-4 hidden rounded-[2rem] bg-white/10 blur-2xl lg:block" />
                                    <div className="pointer-events-none absolute -right-1 top-2 hidden h-20 w-20 rounded-full border border-white/25 lg:block" />

                                    {spotlightLeads.length > 0 ? (
                                        <>
                                            <div className="relative isolate space-y-2 sm:space-y-2.5">
                                                {spotlightLeads.map((item, idx) => {
                                                    const thumb = item.images?.[0]?.url || null;
                                                    const tilt = idx === 0 ? 'sm:-rotate-1' : idx === 1 ? 'sm:rotate-1' : 'sm:-rotate-1';
                                                    const hideOnMobile = idx === 2 ? 'hidden sm:block' : '';
                                                    const locLabel = [item.city, item.country].filter(Boolean).join(', ');
                                                    const isMine = Boolean(currentUser && Number(item.user_id || item.user?.id) === Number(currentUser.id));

                                                    return (
                                                        <div key={item.id} className={`${tilt} ${hideOnMobile}`}>
                                                            <Link
                                                                href={route('buyer-requests.show', item.slug || item.id)}
                                                                className="group flex items-center gap-2.5 rounded-xl border border-white/50 bg-white p-2.5 no-underline shadow-[0_10px_28px_rgba(26,43,75,0.18)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_44px_rgba(26,43,75,0.28)] sm:gap-3 sm:rounded-2xl sm:p-3 sm:shadow-[0_14px_40px_rgba(26,43,75,0.22)]"
                                                            >
                                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e8f6fc] text-[#43ACE9] sm:h-12 sm:w-12 sm:rounded-xl">
                                                                    {thumb ? (
                                                                        <img src={thumb} alt="" className="h-full w-full object-cover" />
                                                                    ) : (
                                                                        <i className="fa-solid fa-clipboard-list text-base sm:text-lg" />
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="truncate text-[13px] font-semibold text-[#1a2b4b] transition group-hover:text-[#43ACE9] sm:text-sm">
                                                                        {item.title}
                                                                    </div>
                                                                    <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] text-slate-500 sm:gap-2 sm:text-[11px]">
                                                                        {locLabel && (
                                                                            <span className="inline-flex min-w-0 items-center gap-1 truncate">
                                                                                <i className="fa-solid fa-location-dot text-[#43ACE9]" />
                                                                                <span className="truncate">{locLabel}</span>
                                                                            </span>
                                                                        )}
                                                                        {item.budget != null && Number(item.budget) > 0 && (
                                                                            <span className="inline-flex shrink-0 font-semibold text-[#1a2b4b]">
                                                                                {formatPrice(item.budget)}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <span className="shrink-0 rounded-full bg-[#43ACE9]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1a7fb8]">
                                                                    {isMine ? 'View' : 'Bid'}
                                                                </span>
                                                            </Link>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            {counts.all > spotlightLeads.length && (
                                                <button
                                                    type="button"
                                                    onClick={() => scrollToLeads('all')}
                                                    className="relative z-10 mt-3 w-full cursor-pointer rounded-xl border border-dashed border-white/70 bg-white/20 py-2.5 text-center text-xs font-semibold text-white backdrop-blur-[2px] transition hover:bg-white/30"
                                                >
                                                    +{counts.all - spotlightLeads.length} more leads below
                                                </button>
                                            )}
                                        </>
                                    ) : (
                                        <div className="rounded-2xl border border-white/30 bg-white/15 p-5 text-center text-white backdrop-blur-xs">
                                            <i className="fa-solid fa-clipboard-list text-2xl mb-2 opacity-80" />
                                            <p className="text-sm font-bold">Fresh Buyer Leads Appear Here</p>
                                            <p className="text-xs text-white/80 mt-1">
                                                Set your alert preferences to get notified as soon as matching buyers post.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Controls */}
                    <div id="seller-leads-board" className="rounded-2xl bg-white border border-[#ECEFF2] p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5 bg-[#F1F5F9] p-1 rounded-xl">
                            {[
                                { key: 'all', label: `All Leads (${leads.length})` },
                                ...(currentUser
                                    ? [
                                          { key: 'open_to_offer', label: 'Open to Offer' },
                                          { key: 'my_offers', label: 'My Offers' },
                                      ]
                                    : []),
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

                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search leads by title, category, city..."
                                className="w-full sm:w-64 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                            />
                            <select
                                value={sort}
                                onChange={(e) => setSort(e.target.value)}
                                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs sm:text-sm font-semibold text-[#23262F] focus:border-[#43ACE9] focus:outline-none"
                            >
                                <option value="latest">Newest First</option>
                                <option value="budget_high">Highest Budget</option>
                                <option value="budget_low">Lowest Budget</option>
                            </select>
                        </div>
                    </div>

                    {/* Leads Grid */}
                    {filtered.length === 0 ? (
                        <div className="rounded-2xl bg-white border border-[#ECEFF2] py-14 px-4 text-center">
                            <i className="fa-regular fa-folder-open text-4xl text-slate-300 mb-3" />
                            <h3 className="text-lg font-bold text-[#23262F]">No Open Buyer Requests</h3>
                            <p className="text-sm text-slate-500 mt-1">Check back soon or adjust your search.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                            {filtered.map((lead) => {
                                const thumb = lead.images?.[0]?.url || null;
                                const loc = [lead.city, lead.country].filter(Boolean).join(', ');
                                return (
                                    <div
                                        key={lead.id}
                                        className="rounded-2xl bg-white border border-[#ECEFF2] p-4 shadow-2xs hover:shadow-md transition-shadow flex flex-col"
                                    >
                                        {thumb && (
                                            <Link
                                                href={route('buyer-requests.show', lead.slug)}
                                                className="h-44 rounded-xl overflow-hidden bg-slate-100 mb-3 block"
                                            >
                                                <img src={thumb} alt={lead.title} className="w-full h-full object-cover" />
                                            </Link>
                                        )}

                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <UserAvatar
                                                    src={lead.user?.profile_pic}
                                                    name={lead.user?.name || 'Buyer'}
                                                    sizeClass="h-6 w-6"
                                                    textSizeClass="text-[10px]"
                                                />
                                                <span className="text-xs font-medium text-slate-600 truncate">
                                                    {lead.user?.name || 'Buyer'}
                                                </span>
                                            </div>
                                            {lead.category?.name && (
                                                <span className="text-[11px] font-semibold text-[#43ACE9] truncate max-w-[130px]">
                                                    {lead.category.name}
                                                </span>
                                            )}
                                        </div>

                                        <Link href={route('buyer-requests.show', lead.slug)} className="block mb-2">
                                            <h3 className="text-base font-extrabold text-[#23262F] line-clamp-2 hover:text-[#43ACE9]">
                                                {lead.title}
                                            </h3>
                                        </Link>

                                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-4">
                                            {loc && (
                                                <span>
                                                    <i className="fa-solid fa-location-dot mr-1 text-slate-400" />
                                                    {loc}
                                                </span>
                                            )}
                                            <span>
                                                <i className="fa-regular fa-handshake mr-1 text-slate-400" />
                                                {lead.offers_count || 0} {lead.offers_count === 1 ? 'offer' : 'offers'}
                                            </span>
                                        </div>

                                        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                            <div>
                                                <div className="text-[11px] text-slate-400">Target Budget</div>
                                                <div className="text-sm font-extrabold text-[#23262F]">
                                                    {lead.budget ? `${Number(lead.budget).toLocaleString()} PKR` : 'Open Budget'}
                                                </div>
                                            </div>

                                            <Link
                                                href={route('buyer-requests.show', lead.slug)}
                                                className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                                                    lead.my_offer
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-[#23262F] hover:bg-black text-white'
                                                }`}
                                            >
                                                {lead.my_offer ? 'Offer Sent' : 'Send Offer'}
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

