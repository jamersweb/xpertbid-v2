import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import AdminPagination from '@/Components/Admin/AdminPagination';
import { Link, router } from '@inertiajs/react';

export default function DynamicFieldsIndex({ fields, categories = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [listingType, setListingType] = useState(filters.listing_type || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const applyFilters = (next = {}) => {
        router.get(
            route('admin.dynamic-fields.index'),
            {
                search: next.search !== undefined ? next.search : search,
                listing_type: next.listing_type !== undefined ? next.listing_type : listingType,
                category_id: next.category_id !== undefined ? next.category_id : categoryId,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleDelete = (field) => {
        setDeleteTarget(field);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(route('admin.dynamic-fields.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminLayout title="Dynamic Fields">
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Dynamic Fields</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Add custom Sell Form fields per category and listing type ({fields.total} total).
                        </p>
                    </div>
                    <Link
                        href={route('admin.dynamic-fields.create')}
                        className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 shadow-sm"
                    >
                        <i className="fa-solid fa-plus text-xs"></i>
                        Add Field
                    </Link>
                </div>

                {/* Filters */}
                <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters();
                        }}
                        className="flex-1 min-w-[220px] flex gap-2"
                    >
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by label or field_name..."
                            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black"
                        >
                            Search
                        </button>
                    </form>

                    <select
                        value={listingType}
                        onChange={(e) => {
                            setListingType(e.target.value);
                            applyFilters({ listing_type: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-black focus:outline-none"
                    >
                        <option value="">All Listing Types</option>
                        <option value="all">All (Normal + Auction)</option>
                        <option value="normal">Normal Only</option>
                        <option value="auction">Auction Only</option>
                    </select>

                    <select
                        value={categoryId}
                        onChange={(e) => {
                            setCategoryId(e.target.value);
                            applyFilters({ category_id: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 max-w-xs focus:border-black focus:outline-none"
                    >
                        <option value="">All Categories</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>

                {/* Table */}
                <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-6 py-3.5 font-semibold">Label / Key</th>
                                    <th className="px-6 py-3.5 font-semibold">Category</th>
                                    <th className="px-6 py-3.5 font-semibold">Listing Type</th>
                                    <th className="px-6 py-3.5 font-semibold">Input Type</th>
                                    <th className="px-6 py-3.5 font-semibold">Required</th>
                                    <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {fields.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                                            No dynamic fields configured yet.
                                        </td>
                                    </tr>
                                ) : (
                                    fields.data.map((field) => (
                                        <tr key={field.id} className="hover:bg-gray-50/70">
                                            <td className="px-6 py-4">
                                                <div className="font-semibold text-gray-900">{field.label}</div>
                                                <div className="text-xs font-mono text-gray-400">{field.field_name}</div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-600">
                                                {field.category?.name || <span className="text-xs text-gray-400">Global (All)</span>}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-800 capitalize">
                                                    {field.listing_type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-xs font-mono text-gray-600">{field.input_type}</td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                        field.is_required ? 'bg-rose-50 text-rose-700' : 'bg-gray-100 text-gray-600'
                                                    }`}
                                                >
                                                    {field.is_required ? 'Required' : 'Optional'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Link
                                                        href={route('admin.dynamic-fields.edit', field.id)}
                                                        className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"
                                                        title="Edit"
                                                    >
                                                        <i className="fa-solid fa-pen-to-square"></i>
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(field)}
                                                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                                                        title="Delete"
                                                    >
                                                        <i className="fa-solid fa-trash"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <AdminPagination paginator={fields} />
                </div>
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Dynamic Field?"
                message={`Are you sure you want to delete "${deleteTarget?.label || ''}"?`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </AdminLayout>
    );
}

