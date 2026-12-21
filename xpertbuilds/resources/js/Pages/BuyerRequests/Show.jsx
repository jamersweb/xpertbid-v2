import React, { useState } from 'react';
import axios from 'axios';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import UserAvatar from '@/Components/UserAvatar';
import ConfirmModal from '@/Components/ConfirmModal';

const WHATSAPP_SUPPORT_NUMBER = '923022113202';

const STATUS_BADGE = {
    open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    fulfilled: 'bg-blue-50 text-blue-700 border-blue-200',
    closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

const OFFER_BADGE = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-600 border-rose-200',
    withdrawn: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function Show({ buyerRequest, isOwner = false, myOffer = null, canOffer = false }) {
    const { auth } = usePage().props;
    const currentUser = auth?.user;

    const [activeImg, setActiveImg] = useState(0);
    const [offerPrice, setOfferPrice] = useState(myOffer?.price ? String(myOffer.price) : '');
    const [offerMessage, setOfferMessage] = useState(myOffer?.message || '');
    const [submittingOffer, setSubmittingOffer] = useState(false);
    const [startingChatId, setStartingChatId] = useState(null);
    const [confirmAcceptOffer, setConfirmAcceptOffer] = useState(null);
    const [confirmWithdraw, setConfirmWithdraw] = useState(false);

    const images = Array.isArray(buyerRequest.images) ? buyerRequest.images : [];
    const offers = Array.isArray(buyerRequest.offers) ? buyerRequest.offers : [];

    const publicLocation = isOwner
        ? buyerRequest.location_label || [buyerRequest.city, buyerRequest.country].filter(Boolean).join(', ')
        : [buyerRequest.city, buyerRequest.country].filter(Boolean).join(', ');

    const openLoginModal = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('xb-open-auth', { detail: 'login' }));
        }
    };

    const handleSubmitOffer = (e) => {
        e.preventDefault();
        if (!currentUser) {
            openLoginModal();
            return;
        }
        setSubmittingOffer(true);

        if (myOffer && myOffer.status === 'pending') {
            router.put(
                route('buyer-request-offers.update', myOffer.id),
                { price: Number(offerPrice), message: offerMessage },
                {
                    preserveScroll: true,
                    onFinish: () => setSubmittingOffer(false),
                }
            );
        } else {
            router.post(
                route('buyer-requests.offers.store', buyerRequest.slug),
                { price: Number(offerPrice), message: offerMessage },
                {
                    preserveScroll: true,
                    onFinish: () => setSubmittingOffer(false),
                }
            );
        }
    };

    const handleWithdrawOffer = () => {
        if (!myOffer) return;
        router.delete(route('buyer-request-offers.destroy', myOffer.id), {
            preserveScroll: true,
            onSuccess: () => {
                setOfferPrice('');
                setOfferMessage('');
            },
            onFinish: () => setConfirmWithdraw(false),
        });
    };

    const handleAcceptOffer = () => {
        if (!confirmAcceptOffer) return;
        router.post(
            route('buyer-requests.offers.accept', [buyerRequest.slug, confirmAcceptOffer.id]),
            {},
            {
                preserveScroll: true,
                onFinish: () => setConfirmAcceptOffer(null),
            }
        );
    };

    const handleRejectOffer = (offer) => {
        router.post(
            route('buyer-requests.offers.reject', [buyerRequest.slug, offer.id]),
            {},
            { preserveScroll: true }
        );
    };

    const handleStartChat = async (offer) => {
        if (!currentUser) {
            openLoginModal();
            return;
        }
        const otherUserId = isOwner ? offer.seller_id : buyerRequest.user_id;
        if (!otherUserId || startingChatId) return;
        setStartingChatId(offer.id);

        try {
            const { data } = await axios.post(route('chat.initiate'), {
                user_id: otherUserId,
                buyer_request_offer_id: offer.id,
            });
            if (data?.id) {
                router.visit(route('chat.open', data.id));
            }
        } catch {
            // ignore
        } finally {
            setStartingChatId(null);
        }
    };

    const acceptedOffer = buyerRequest.accepted_offer;
    const whatsappHref = `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=${encodeURIComponent(
        `Hi XpertBuilds Support, I need assistance with accepted Buyer Request "${buyerRequest.title}" (${window.location.href}).`
    )}`;

    return (
        <AppLayout title={buyerRequest.title}>
            <Head title={`${buyerRequest.title} | Buyer Request`} />

            <div className="bg-[#F7F8F9] min-h-screen py-6 sm:py-8">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
                    {/* Top Navigation Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => (window.history.length > 1 ? window.history.back() : router.visit(route('seller.buyer-requests.browse')))}
                                className="h-9 w-9 rounded-full bg-[#EDEDED] hover:bg-slate-200 flex items-center justify-center text-[#23262F] cursor-pointer"
                                aria-label="Back"
                            >
                                <i className="fa-solid fa-chevron-left text-xs" />
                            </button>
                            <span className="text-sm font-bold text-slate-600">Buyer Request Detail</span>
                        </div>

                        <div className="flex items-center gap-2">
                            {isOwner && buyerRequest.status !== 'fulfilled' && (
                                <Link
                                    href={route('buyer-requests.edit', buyerRequest.slug)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#23262F] hover:bg-slate-50"
                                >
                                    Edit Request
                                </Link>
                            )}
                            <Link
                                href={route('seller.buyer-requests.browse')}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#23262F] hover:bg-slate-50"
                            >
                                All Leads
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left 7 Columns: Request Info + Images + Offers */}
                        <div className="lg:col-span-7 space-y-6">
                            <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 sm:p-6 shadow-xs space-y-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold uppercase ${
                                            STATUS_BADGE[buyerRequest.status] || STATUS_BADGE.open
                                        }`}
                                    >
                                        {buyerRequest.status}
                                    </span>
                                    {buyerRequest.category?.name && (
                                        <span className="text-xs font-semibold text-slate-500">
                                            {[buyerRequest.category?.name, buyerRequest.sub_category?.name, buyerRequest.child_category?.name]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </span>
                                    )}
                                </div>

                                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F] leading-tight">
                                    {buyerRequest.title}
                                </h1>

                                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <UserAvatar
                                            src={buyerRequest.user?.profile_pic}
                                            name={buyerRequest.user?.name || 'Buyer'}
                                            sizeClass="h-9 w-9"
                                        />
                                        <div>
                                            <div className="text-xs text-slate-400">Posted by</div>
                                            <div className="text-sm font-bold text-[#23262F]">
                                                {buyerRequest.user?.name || 'Buyer'}
                                            </div>
                                        </div>
                                        {!isOwner && myOffer && myOffer.status !== 'withdrawn' && (
                                            <button
                                                type="button"
                                                disabled={startingChatId === myOffer.id}
                                                onClick={() => handleStartChat(myOffer)}
                                                className="ml-2 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#23262F] px-3 py-1.5 text-xs font-bold cursor-pointer"
                                            >
                                                <i className="fa-regular fa-comment-dots text-[#43ACE9]" />
                                                {startingChatId === myOffer.id ? 'Opening...' : 'Chat with Buyer'}
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-4 text-sm">
                                        {buyerRequest.budget && (
                                            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-1.5">
                                                <span className="text-xs text-emerald-700 mr-1.5">Target Budget:</span>
                                                <strong className="text-emerald-800">
                                                    {Number(buyerRequest.budget).toLocaleString()} PKR
                                                </strong>
                                            </div>
                                        )}
                                        {publicLocation && (
                                            <div className="text-xs font-semibold text-slate-600">
                                                <i className="fa-solid fa-location-dot text-[#43ACE9] mr-1.5" />
                                                {publicLocation}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Gallery */}
                                {images.length > 0 && (
                                    <div className="space-y-2.5 pt-2">
                                        <div className="rounded-2xl overflow-hidden bg-slate-100 h-64 sm:h-80 border border-slate-200">
                                            <img
                                                src={images[activeImg]?.url}
                                                alt={buyerRequest.title}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        {images.length > 1 && (
                                            <div className="flex gap-2 overflow-x-auto pb-1">
                                                {images.map((img, idx) => (
                                                    <button
                                                        key={img.id}
                                                        type="button"
                                                        onClick={() => setActiveImg(idx)}
                                                        className={`h-16 w-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                                                            idx === activeImg ? 'border-[#23262F]' : 'border-transparent opacity-70'
                                                        }`}
                                                    >
                                                        <img src={img.url} alt="" className="w-full h-full object-cover" />
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Description */}
                                {buyerRequest.description && (
                                    <div className="pt-3 border-t border-slate-100">
                                        <h2 className="text-sm font-bold text-[#23262F] mb-2">Requirements</h2>
                                        <div
                                            className="prose prose-sm max-w-none text-slate-600"
                                            dangerouslySetInnerHTML={{ __html: buyerRequest.description }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Competing Offers List */}
                            <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 sm:p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-extrabold text-[#23262F]">
                                        Submitted Offers ({offers.length})
                                    </h2>
                                </div>

                                {offers.length === 0 ? (
                                    <p className="text-sm text-slate-500 py-4 text-center">
                                        No offers submitted yet. Be the first to quote!
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {offers.map((offer) => {
                                            const isMyOffer = currentUser && Number(offer.seller_id) === Number(currentUser.id);
                                            const canChat = isOwner && offer.status !== 'withdrawn';
                                            return (
                                                <div
                                                    key={offer.id}
                                                    className={`rounded-xl border p-4 space-y-2.5 ${
                                                        offer.status === 'accepted'
                                                            ? 'border-emerald-300 bg-emerald-50/40'
                                                            : 'border-slate-200 bg-white'
                                                    }`}
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2.5">
                                                            <UserAvatar
                                                                src={offer.seller?.profile_pic}
                                                                name={offer.seller?.name || 'Seller'}
                                                                sizeClass="h-8 w-8"
                                                            />
                                                            <div>
                                                                <div className="text-sm font-bold text-[#23262F]">
                                                                    {offer.seller?.name || 'Seller'}
                                                                    {isMyOffer && (
                                                                        <span className="ml-1.5 text-[11px] font-semibold text-[#43ACE9]">
                                                                            (You)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span
                                                                    className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                                        OFFER_BADGE[offer.status] || OFFER_BADGE.pending
                                                                    }`}
                                                                >
                                                                    {offer.status}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <div className="text-lg font-extrabold text-[#23262F]">
                                                            {Number(offer.price).toLocaleString()} PKR
                                                        </div>
                                                    </div>

                                                    {offer.message && (
                                                        <p className="text-sm text-slate-600 leading-relaxed">
                                                            {offer.message}
                                                        </p>
                                                    )}

                                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                                        {isOwner && buyerRequest.status === 'open' && offer.status === 'pending' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setConfirmAcceptOffer(offer)}
                                                                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                                                                >
                                                                    Accept Offer
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRejectOffer(offer)}
                                                                    className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                                                                >
                                                                    Reject
                                                                </button>
                                                            </>
                                                        )}

                                                        {canChat && (
                                                            <button
                                                                type="button"
                                                                disabled={startingChatId === offer.id}
                                                                onClick={() => handleStartChat(offer)}
                                                                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#23262F] px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                                                            >
                                                                <i className="fa-regular fa-comment-dots mr-1.5" />
                                                                {startingChatId === offer.id ? 'Opening...' : 'Chat'}
                                                            </button>
                                                        )}

                                                        {offer.status === 'accepted' && (isOwner || isMyOffer) && (
                                                            <a
                                                                href={whatsappHref}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3.5 py-1.5 text-xs font-bold"
                                                            >
                                                                <i className="fa-brands fa-whatsapp mr-1.5" />
                                                                WhatsApp Support
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right 5 Columns: Request Summary + Submit / Edit Offer Card */}
                        <div className="lg:col-span-5 space-y-4">
                            <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 shadow-xs space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-extrabold text-[#23262F]">Request Summary</h3>
                                    <span
                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                            STATUS_BADGE[buyerRequest.status] || STATUS_BADGE.open
                                        }`}
                                    >
                                        {buyerRequest.status}
                                    </span>
                                </div>
                                <div className="divide-y divide-slate-100 text-xs">
                                    <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-slate-500">Category</span>
                                        <span className="font-semibold text-[#23262F] text-right">
                                            {[buyerRequest.category?.name, buyerRequest.sub_category?.name]
                                                .filter(Boolean)
                                                .join(' · ') || 'General'}
                                        </span>
                                    </div>
                                    <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-slate-500">Target Budget</span>
                                        <span className="font-bold text-emerald-700">
                                            {buyerRequest.budget
                                                ? `${Number(buyerRequest.budget).toLocaleString()} PKR`
                                                : 'Flexible'}
                                        </span>
                                    </div>
                                    <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-slate-500">Location</span>
                                        <span className="font-semibold text-[#23262F] text-right">
                                            {publicLocation || 'Pakistan'}
                                        </span>
                                    </div>
                                    <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-slate-500">Submitted Offers</span>
                                        <span className="font-bold text-[#23262F]">{offers.length}</span>
                                    </div>
                                    <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-slate-500">Posted On</span>
                                        <span className="font-semibold text-[#23262F]">
                                            {buyerRequest.created_at
                                                ? new Date(buyerRequest.created_at).toLocaleDateString()
                                                : '-'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {acceptedOffer && (
                                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2">
                                    <div className="text-xs font-bold uppercase text-emerald-700">Accepted Offer</div>
                                    <div className="text-2xl font-extrabold text-emerald-900">
                                        {Number(acceptedOffer.price).toLocaleString()} PKR
                                    </div>
                                    <p className="text-xs text-emerald-800">
                                        Accepted from <strong>{acceptedOffer.seller?.name}</strong>.
                                    </p>
                                </div>
                            )}

                            {!currentUser && buyerRequest.status === 'open' && (
                                <div className="rounded-2xl bg-white border border-[#ECEFF2] p-6 shadow-xs text-center space-y-3">
                                    <h3 className="text-lg font-extrabold text-[#23262F]">Want to Submit an Offer?</h3>
                                    <p className="text-sm text-slate-500">
                                        Sign in to quote your price and chat directly with the buyer.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={openLoginModal}
                                        className="w-full rounded-xl bg-[#23262F] hover:bg-black text-white py-3 text-sm font-bold cursor-pointer"
                                    >
                                        Sign In to Submit Offer
                                    </button>
                                </div>
                            )}

                            {canOffer && (
                                <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 sm:p-6 shadow-xs space-y-4">
                                    <div>
                                        <h3 className="text-lg font-extrabold text-[#23262F]">
                                            {myOffer && myOffer.status === 'pending' ? 'Update Your Offer' : 'Submit Your Offer'}
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Enter your quote in PKR and explain what is included.
                                        </p>
                                    </div>

                                    <form onSubmit={handleSubmitOffer} className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                                                Offer Price (PKR) *
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                required
                                                value={offerPrice}
                                                onChange={(e) => setOfferPrice(e.target.value)}
                                                placeholder="Enter your quote in PKR"
                                                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-bold text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                                                Message / Proposal
                                            </label>
                                            <textarea
                                                rows={4}
                                                value={offerMessage}
                                                onChange={(e) => setOfferMessage(e.target.value)}
                                                placeholder="Timeline, material quality, warranty, etc."
                                                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm text-[#23262F] focus:border-[#43ACE9] focus:bg-white focus:outline-none"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={submittingOffer}
                                            className="w-full rounded-xl bg-[#23262F] hover:bg-black text-white py-3 text-sm font-bold disabled:opacity-50 cursor-pointer"
                                        >
                                            {submittingOffer
                                                ? 'Submitting...'
                                                : myOffer && myOffer.status === 'pending'
                                                    ? 'Update Offer'
                                                    : 'Submit Offer'}
                                        </button>

                                        {myOffer && myOffer.status === 'pending' && (
                                            <button
                                                type="button"
                                                onClick={() => setConfirmWithdraw(true)}
                                                className="w-full rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 py-2.5 text-xs font-bold cursor-pointer"
                                            >
                                                Withdraw Offer
                                            </button>
                                        )}
                                    </form>
                                </div>
                            )}

                            {isOwner && (
                                <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 shadow-xs space-y-2">
                                    <h3 className="text-sm font-bold text-[#23262F]">Buyer Tips</h3>
                                    <p className="text-xs text-slate-500 leading-relaxed">
                                        Compare quotes from sellers, use <strong>Chat</strong> to clarify scope, and click{' '}
                                        <strong>Accept Offer</strong> when you are ready to finalize.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmModal
                open={Boolean(confirmAcceptOffer)}
                onCancel={() => setConfirmAcceptOffer(null)}
                onConfirm={handleAcceptOffer}
                title="Accept This Offer?"
                message={`Accepting ${confirmAcceptOffer?.seller?.name}'s offer of ${Number(confirmAcceptOffer?.price || 0).toLocaleString()} PKR will mark this request as fulfilled and reject other pending offers.`}
                confirmText="Accept Offer"
                variant="warning"
            />

            <ConfirmModal
                open={confirmWithdraw}
                onCancel={() => setConfirmWithdraw(false)}
                onConfirm={handleWithdrawOffer}
                title="Withdraw Offer?"
                message="Are you sure you want to withdraw your offer?"
                confirmText="Withdraw"
                variant="danger"
            />
        </AppLayout>
    );
}

