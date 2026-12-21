import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { Link, router } from '@inertiajs/react';

const resolveMediaUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
        return path;
    }
    return `/storage/${path}`;
};

const formatDateTime = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleString();
};

const formatFieldLabel = (key, fieldLabels = {}) => {
    if (fieldLabels[key]) return fieldLabels[key];
    return String(key)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

const statusBadge = (status) => {
    switch (status) {
        case 'active':
            return { label: 'Active (Published)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
        case 'inactive':
        case 'pending':
            return { label: 'Pending Approval', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
        case 'rejected':
            return { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
        default:
            return { label: status || 'Unknown', cls: 'bg-gray-100 text-gray-700 border-gray-200' };
    }
};

export default function AdminListingShow({ listing, fieldLabels = {}, pendingCategoryNames = {} }) {
    const images = Array.isArray(listing.images) ? listing.images : [];
    const videos = Array.isArray(listing.videos) ? listing.videos : [];
    const variations = Array.isArray(listing.variations) ? listing.variations : [];
    const features =
        listing.category_features && typeof listing.category_features === 'object'
            ? Object.entries(listing.category_features).filter(([, v]) => v !== null && v !== '')
            : [];

    const pending = listing.pending_changes && typeof listing.pending_changes === 'object' ? listing.pending_changes : null;

    const [activeImage, setActiveImage] = useState(images[0] || null);
    const [confirmModal, setConfirmModal] = useState(null);
    const [rejectChangesOpen, setRejectChangesOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [processingAction, setProcessingAction] = useState(false);
    const badge = statusBadge(listing.status);

    const categoryPath = [
        listing.category?.name,
        listing.sub_category?.name || listing.subCategory?.name,
        listing.child_category?.name || listing.childCategory?.name,
    ]
        .filter(Boolean)
        .join(' › ');

    const pendingCategoryPath = pending
        ? [
              pendingCategoryNames[pending.category_id],
              pendingCategoryNames[pending.sub_category_id],
              pendingCategoryNames[pending.child_category_id],
          ]
              .filter(Boolean)
              .join(' › ')
        : '';

    const handleApproveChanges = () => {
        setProcessingAction(true);
        router.post(route('admin.listings.approve-changes', listing.slug), {}, {
            preserveScroll: true,
            onFinish: () => setProcessingAction(false),
        });
    };

    const handleRejectChangesSubmit = (e) => {
        e.preventDefault();
        setProcessingAction(true);
        router.post(
            route('admin.listings.reject-changes', listing.slug),
            { reason: rejectReason },
            {
                preserveScroll: true,
                onFinish: () => {
                    setProcessingAction(false);
                    setRejectChangesOpen(false);
                    setRejectReason('');
                },
            }
        );
    };

    const diffRows = pending
        ? [
              { label: 'Title', oldVal: listing.title, newVal: pending.title },
              { label: 'Listing Type', oldVal: listing.list_type, newVal: pending.list_type },
              { label: 'Category', oldVal: categoryPath, newVal: pendingCategoryPath },
              { label: 'Price (PKR)', oldVal: listing.price ?? '—', newVal: pending.price ?? '—' },
              { label: 'Purchase Mode', oldVal: listing.purchase_mode ?? '—', newVal: pending.purchase_mode ?? '—' },
              { label: 'Discount', oldVal: listing.discount_value ? `${listing.discount_value} (${listing.discount_type})` : 'None', newVal: pending.discount_value ? `${pending.discount_value} (${pending.discount_type})` : 'None' },
              { label: 'Stock', oldVal: listing.stock ?? '—', newVal: pending.stock ?? '—' },
              { label: 'Minimum Bid (PKR)', oldVal: listing.minimum_bid ?? '—', newVal: pending.minimum_bid ?? '—' },
              { label: 'Market Price (PKR)', oldVal: listing.market_price ?? '—', newVal: pending.market_price ?? '—' },
              { label: 'Start Date & Time', oldVal: formatDateTime(listing.start_at), newVal: formatDateTime(pending.start_at) },
              { label: 'End Date & Time', oldVal: formatDateTime(listing.end_at), newVal: formatDateTime(pending.end_at) },
              { label: 'Address', oldVal: listing.address || '—', newVal: pending.address || '—' },
              { label: 'Description', oldVal: listing.description || '', newVal: pending.description || '', isHtml: true },
              {
                  label: 'Dynamic Fields',
                  oldVal: JSON.stringify(listing.category_features || {}),
                  newVal: JSON.stringify(pending.category_features || {}),
              },
              {
                  label: 'Variations',
                  oldVal: JSON.stringify(listing.variations || []),
                  newVal: JSON.stringify(pending.variations || []),
              },
          ].filter((r) => String(r.oldVal ?? '') !== String(r.newVal ?? ''))
        : [];

    const handleApprove = () => {
        router.post(route('admin.listings.approve', listing.slug), {}, { preserveScroll: true });
    };

    const handleReject = () => {
        setConfirmModal({
            title: 'Reject Listing?',
            message: 'This listing will be marked as rejected and will not appear on the storefront.',
            confirmText: 'Yes, Reject',
            variant: 'warning',
            onConfirm: () => {
                setProcessingAction(true);
                router.post(route('admin.listings.reject', listing.slug), {}, {
                    preserveScroll: true,
                    onFinish: () => {
                        setProcessingAction(false);
                        setConfirmModal(null);
                    },
                });
            },
        });
    };

    const handleDelete = () => {
        setConfirmModal({
            title: 'Delete Listing Permanently?',
            message: `Are you sure you want to delete "${listing.title}"?`,
            confirmText: 'Yes, Delete',
            variant: 'danger',
            onConfirm: () => {
                setProcessingAction(true);
                router.delete(route('admin.listings.destroy', listing.slug), {
                    onFinish: () => {
                        setProcessingAction(false);
                        setConfirmModal(null);
                    },
                });
            },
        });
    };

    return (
        <AdminLayout title={`Review: ${listing.title}`}>
            <div className="space-y-6 max-w-6xl">
                {/* Top Header & Approval Actions */}
                <div className="flex flex-wrap items-start justify-between gap-4 bg-white rounded-2xl border border-gray-200 p-6">
                    <div className="space-y-2">
                        <Link
                            href={route('admin.listings.index')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-black"
                        >
                            <i className="fa-solid fa-arrow-left" />
                            Back to Listings
                        </Link>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-2xl font-bold text-gray-900">{listing.title}</h1>
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${badge.cls}`}>
                                {badge.label}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-gray-100 text-gray-800">
                                {listing.list_type}
                            </span>
                            {listing.is_featured && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-600 text-white">
                                    <i className="fa-solid fa-star text-[10px]" />
                                    Featured
                                </span>
                            )}
                        </div>
                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                            <span>
                                <i className="fa-solid fa-folder-tree mr-1 text-gray-400" />
                                {categoryPath || 'Uncategorized'}
                            </span>
                            <span>
                                <i className="fa-regular fa-clock mr-1 text-gray-400" />
                                Submitted: {formatDateTime(listing.created_at)}
                            </span>
                            <span>
                                <i className="fa-solid fa-link mr-1 text-gray-400" />
                                Slug: {listing.slug}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {listing.status !== 'active' && (
                            <button
                                type="button"
                                onClick={handleApprove}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs"
                            >
                                <i className="fa-solid fa-check" />
                                Approve Listing
                            </button>
                        )}
                        {listing.status !== 'rejected' && (
                            <button
                                type="button"
                                onClick={handleReject}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-sm font-semibold rounded-xl"
                            >
                                <i className="fa-solid fa-ban" />
                                Reject
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => router.post(route('admin.listings.toggle-featured', listing.slug), {}, { preserveScroll: true })}
                            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-sm font-medium rounded-xl"
                        >
                            <i className={`fa-solid fa-star ${listing.is_featured ? 'text-blue-600' : 'text-gray-400'}`} />
                            {listing.is_featured ? 'Unfeature' : 'Make Featured'}
                        </button>
                        <Link
                            href={route('admin.listings.edit', listing.slug)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-black hover:bg-gray-800 text-white text-sm font-medium rounded-xl"
                        >
                            <i className="fa-solid fa-pen-to-square" />
                            Edit
                        </Link>
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-medium rounded-xl"
                        >
                            <i className="fa-solid fa-trash" />
                        </button>
                    </div>
                </div>

                {/* Pending Update Review (Active Listing Edits) */}
                {pending && (
                    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                                    <i className="fa-solid fa-clock" />
                                    Pending Changes Awaiting Approval
                                </div>
                                <p className="text-xs text-gray-600 mt-1.5">
                                    Submitted: {formatDateTime(listing.pending_changes_at)} · The current listing remains live until you approve or reject these edits.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                    type="button"
                                    disabled={processingAction}
                                    onClick={handleApproveChanges}
                                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                    <i className="fa-solid fa-check" />
                                    Approve &amp; Apply Changes
                                </button>
                                <button
                                    type="button"
                                    disabled={processingAction}
                                    onClick={() => setRejectChangesOpen(true)}
                                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                    <i className="fa-solid fa-xmark" />
                                    Reject Changes (Email User)
                                </button>
                            </div>
                        </div>

                        {diffRows.length > 0 && (
                            <div className="rounded-xl border border-amber-200 bg-white overflow-hidden">
                                <table className="w-full text-left text-xs sm:text-sm">
                                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                        <tr>
                                            <th className="px-4 py-2.5 w-44">Field</th>
                                            <th className="px-4 py-2.5">Current (Live)</th>
                                            <th className="px-4 py-2.5">Requested (New)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {diffRows.map((row) => (
                                            <tr key={row.label}>
                                                <td className="px-4 py-3 font-semibold text-gray-800 align-top">{row.label}</td>
                                                <td className="px-4 py-3 text-gray-500 align-top break-words">
                                                    {row.isHtml ? (
                                                        <div className="prose prose-xs max-w-none" dangerouslySetInnerHTML={{ __html: row.oldVal || '—' }} />
                                                    ) : (
                                                        String(row.oldVal ?? '—')
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-emerald-800 bg-emerald-50/40 font-medium align-top break-words">
                                                    {row.isHtml ? (
                                                        <div className="prose prose-xs max-w-none" dangerouslySetInnerHTML={{ __html: row.newVal || '—' }} />
                                                    ) : (
                                                        String(row.newVal ?? '—')
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Media Diff (Images / Videos) */}
                        {(JSON.stringify(images) !== JSON.stringify(pending.images || []) ||
                            JSON.stringify(videos) !== JSON.stringify(pending.videos || [])) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-2">
                                    <div className="text-xs font-bold uppercase text-gray-500">
                                        Requested Images ({(pending.images || []).length})
                                    </div>
                                    <div className="grid grid-cols-4 gap-2">
                                        {(pending.images || []).map((img, i) => (
                                            <img key={i} src={resolveMediaUrl(img)} alt="" className="w-full h-16 object-cover rounded-lg border border-gray-200" />
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-amber-200 bg-white p-4 space-y-2">
                                    <div className="text-xs font-bold uppercase text-gray-500">
                                        Requested Videos ({(pending.videos || []).length})
                                    </div>
                                    <div className="space-y-2">
                                        {(pending.videos || []).map((vid, i) => (
                                            <video key={i} src={resolveMediaUrl(vid)} controls preload="metadata" className="w-full h-28 rounded-lg bg-black object-cover" />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left 2 Columns */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Images & Videos */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">
                                Media ({images.length} Photos, {videos.length} Videos)
                            </h2>

                            {images.length > 0 ? (
                                <div className="space-y-3">
                                    <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50 h-80 flex items-center justify-center">
                                        <img
                                            src={resolveMediaUrl(activeImage || images[0])}
                                            alt={listing.title}
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                                        {images.map((img, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => setActiveImage(img)}
                                                className={`relative rounded-xl overflow-hidden border aspect-square bg-gray-50 ${
                                                    (activeImage || images[0]) === img
                                                        ? 'border-black ring-2 ring-black/20'
                                                        : 'border-gray-200'
                                                }`}
                                            >
                                                <img src={resolveMediaUrl(img)} alt="" className="w-full h-full object-cover" />
                                                <span className="absolute top-1 left-1 bg-black/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                                    {idx === 0 ? 'Cover' : `#${idx + 1}`}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center text-sm text-gray-400">
                                    No images uploaded.
                                </div>
                            )}

                            {videos.length > 0 && (
                                <div className="pt-4 border-t border-gray-100 space-y-2">
                                    <h3 className="text-sm font-medium text-gray-800">Videos</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {videos.map((vid, idx) => (
                                            <video
                                                key={idx}
                                                src={resolveMediaUrl(vid)}
                                                controls
                                                preload="metadata"
                                                className="w-full h-48 rounded-xl bg-black object-cover border border-gray-200"
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Description */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
                            <h2 className="text-base font-semibold text-gray-900">Description</h2>
                            {listing.description ? (
                                <div
                                    className="prose prose-sm max-w-none text-gray-700"
                                    dangerouslySetInnerHTML={{ __html: listing.description }}
                                />
                            ) : (
                                <p className="text-sm text-gray-400">No description provided.</p>
                            )}
                        </div>

                        {/* Dynamic Category Fields */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">Category Specifications</h2>
                            {features.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {features.map(([key, val]) => (
                                        <div key={key} className="rounded-xl bg-gray-50 border border-gray-100 px-4 py-3">
                                            <div className="text-xs text-gray-500">{formatFieldLabel(key, fieldLabels)}</div>
                                            <div className="text-sm font-semibold text-gray-900 mt-0.5">
                                                {typeof val === 'boolean' ? (val ? 'Yes' : 'No') : Array.isArray(val) ? val.join(', ') : String(val)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-400">No custom category specifications filled.</p>
                            )}
                        </div>

                        {/* Variations (Normal) */}
                        {listing.list_type === 'normal' && variations.length > 0 && (
                            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
                                <h2 className="text-base font-semibold text-gray-900">Variations ({variations.length})</h2>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                            <tr>
                                                <th className="px-4 py-2.5">Name</th>
                                                <th className="px-4 py-2.5">Price (PKR)</th>
                                                <th className="px-4 py-2.5">Discount</th>
                                                <th className="px-4 py-2.5">Stock</th>
                                                <th className="px-4 py-2.5">SKU</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {variations.map((v, idx) => (
                                                <tr key={idx}>
                                                    <td className="px-4 py-2.5 font-medium text-gray-900">{v.name || '—'}</td>
                                                    <td className="px-4 py-2.5">{v.price ? `${Number(v.price).toLocaleString()} PKR` : '—'}</td>
                                                    <td className="px-4 py-2.5">
                                                        {v.discount_value ? `${v.discount_value} (${v.discount_type || 'flat'})` : '—'}
                                                    </td>
                                                    <td className="px-4 py-2.5">{v.stock ?? '—'}</td>
                                                    <td className="px-4 py-2.5 text-xs text-gray-500">{v.sku || '—'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Sidebar */}
                    <div className="space-y-6">
                        {/* Pricing or Auction Summary */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
                            <h2 className="text-base font-semibold text-gray-900">
                                {listing.list_type === 'auction' ? 'Auction Details' : 'Pricing & Purchase Mode'}
                            </h2>

                            {listing.list_type === 'auction' ? (
                                <dl className="space-y-2.5 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Minimum Bid</dt>
                                        <dd className="font-bold text-gray-900">
                                            {Number(listing.minimum_bid || 0).toLocaleString()} PKR
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Market Price</dt>
                                        <dd className="font-semibold text-gray-800">
                                            {listing.market_price ? `${Number(listing.market_price).toLocaleString()} PKR` : '—'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Start Date</dt>
                                        <dd className="font-medium text-gray-800">{formatDateTime(listing.start_at)}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">End Date</dt>
                                        <dd className="font-medium text-gray-800">{formatDateTime(listing.end_at)}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Winner</dt>
                                        <dd className="font-medium text-gray-800">{listing.winner?.name || 'Not assigned'}</dd>
                                    </div>
                                </dl>
                            ) : (
                                <dl className="space-y-2.5 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Price</dt>
                                        <dd className="font-bold text-gray-900">
                                            {Number(listing.price || 0).toLocaleString()} PKR
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Purchase Mode</dt>
                                        <dd className="font-semibold text-gray-800 capitalize">
                                            {listing.purchase_mode === 'whatsapp' ? 'WhatsApp Support' : 'Direct Checkout'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Discount</dt>
                                        <dd className="font-medium text-gray-800">
                                            {listing.discount_value
                                                ? `${listing.discount_value} (${listing.discount_type || 'flat'})`
                                                : 'None'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Stock</dt>
                                        <dd className="font-medium text-gray-800">{listing.stock ?? '—'}</dd>
                                    </div>
                                </dl>
                            )}
                        </div>

                        {/* Seller Info */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
                            <h2 className="text-base font-semibold text-gray-900">Seller Account</h2>
                            <dl className="space-y-2 text-sm">
                                <div>
                                    <dt className="text-xs text-gray-500">Name</dt>
                                    <dd className="font-semibold text-gray-900">{listing.user?.name || '—'}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-gray-500">Email</dt>
                                    <dd className="text-gray-700 break-all">{listing.user?.email || '—'}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-gray-500">Phone</dt>
                                    <dd className="text-gray-700">{listing.user?.phone || '—'}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-gray-500">Role</dt>
                                    <dd className="text-gray-700 uppercase text-xs font-semibold">{listing.user?.role || '—'}</dd>
                                </div>
                            </dl>
                        </div>

                        {/* Location */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
                            <h2 className="text-base font-semibold text-gray-900">Location</h2>
                            <dl className="space-y-2 text-sm">
                                <div>
                                    <dt className="text-xs text-gray-500">Address</dt>
                                    <dd className="text-gray-800">{listing.address || '—'}</dd>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <dt className="text-xs text-gray-500">City</dt>
                                        <dd className="font-medium text-gray-800">{listing.city || '—'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-gray-500">State</dt>
                                        <dd className="font-medium text-gray-800">{listing.state || '—'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-gray-500">Country</dt>
                                        <dd className="font-medium text-gray-800">{listing.country || '—'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-gray-500">Area</dt>
                                        <dd className="font-medium text-gray-800">{listing.area || '—'}</dd>
                                    </div>
                                </div>
                                {listing.latitude && listing.longitude && (
                                    <div className="text-xs text-gray-500">
                                        Coords: {listing.latitude}, {listing.longitude}
                                    </div>
                                )}
                                {listing.map_url && (
                                    <a
                                        href={listing.map_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline pt-1"
                                    >
                                        <i className="fa-solid fa-location-dot" />
                                        Open in Google Maps
                                    </a>
                                )}
                            </dl>
                        </div>

                        {/* SEO Metadata */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-2.5">
                            <h2 className="text-base font-semibold text-gray-900">SEO Summary</h2>
                            <div className="text-xs space-y-2">
                                <div>
                                    <span className="text-gray-500 block">Meta Title</span>
                                    <span className="font-medium text-gray-800">{listing.meta_title || '—'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-500 block">Meta Description</span>
                                    <span className="text-gray-700">{listing.meta_description || '—'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-500 block">Robots</span>
                                    <span className="font-mono text-gray-700">{listing.robots || 'index,follow'}</span>
                                </div>
                                {listing.seo_keywords && (
                                    <div>
                                        <span className="text-gray-500 block">Keywords</span>
                                        <span className="text-gray-700">{listing.seo_keywords}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmModal
                open={Boolean(confirmModal)}
                title={confirmModal?.title}
                message={confirmModal?.message}
                confirmText={confirmModal?.confirmText}
                variant={confirmModal?.variant}
                processing={processingAction}
                onConfirm={confirmModal?.onConfirm}
                onCancel={() => !processingAction && setConfirmModal(null)}
            />

            {rejectChangesOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
                    onClick={() => !processingAction && setRejectChangesOpen(false)}
                >
                    <form
                        onSubmit={handleRejectChangesSubmit}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md rounded-2xl bg-white border border-gray-100 shadow-2xl p-6 space-y-4"
                    >
                        <h3 className="text-base font-bold text-gray-900">Reject Pending Changes?</h3>
                        <p className="text-sm text-gray-500">
                            The live listing will remain active with its previous details, and the seller will be notified by email.
                        </p>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Reason (optional — included in email)
                            </label>
                            <textarea
                                rows={3}
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="e.g., Please upload clearer product photos or verify the price."
                                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                disabled={processingAction}
                                onClick={() => setRejectChangesOpen(false)}
                                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={processingAction}
                                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                            >
                                {processingAction ? 'Sending...' : 'Reject & Notify Seller'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </AdminLayout>
    );
}

