import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { Link, router } from '@inertiajs/react';

export default function CategoriesIndex({ categories = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [expanded, setExpanded] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(route('admin.categories.index'), { search }, { preserveState: true });
    };

    const toggleExpand = (id) => {
        setExpanded((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    const assetUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `${window.location.origin}/${path.replace(/^\/+/, '')}`;
    };

    const deleteCategory = (cat) => {
        setDeleteTarget(cat);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(route('admin.categories.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    const renderCategoryRows = (cat, depth = 0) => {
        const styles = {
            0: { bg: 'bg-white', badge: 'bg-sky-100 text-sky-700', label: 'Main' },
            1: { bg: 'bg-emerald-50/15', badge: 'bg-emerald-100 text-emerald-700', label: 'Sub' },
            2: { bg: 'bg-gray-50/40', badge: 'bg-indigo-100 text-indigo-700', label: 'Child' },
        };

        const currentStyle = styles[depth] || styles[2];
        const isExpanded = Boolean(expanded[cat.id]);
        const children = cat.sub_categories || cat.subCategories || cat.child_categories || cat.childCategories || [];
        const hasChildren = children.length > 0;
        const imageUrl = assetUrl(cat.image);

        const rows = [
            <tr key={cat.id} className={`${currentStyle.bg} hover:bg-gray-50/80 transition-all border-b border-gray-100`}>
                <td className="px-6 py-4">
                    <div
                        className="w-10 h-10 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shadow-sm"
                        style={{ marginLeft: `${depth * 2}rem` }}
                    >
                        {imageUrl ? (
                            <img src={imageUrl} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                        ) : (
                            <i className="fa-solid fa-folder text-gray-300"></i>
                        )}
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="flex items-center gap-3" style={{ marginLeft: `${depth * 1.5}rem` }}>
                        {hasChildren ? (
                            <button
                                type="button"
                                onClick={() => toggleExpand(cat.id)}
                                className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                                    isExpanded ? 'bg-black text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                }`}
                            >
                                <i className={`fa-solid fa-chevron-right text-[10px] transition-transform ${isExpanded ? 'rotate-90' : ''}`}></i>
                            </button>
                        ) : (
                            <div className="w-6 h-6 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                            </div>
                        )}
                        <div>
                            <span className={`font-bold text-gray-900 ${depth === 0 ? 'text-base' : 'text-sm'}`}>{cat.name}</span>
                            <p className="text-[11px] text-gray-400 font-medium">/{cat.slug}</p>
                        </div>
                    </div>
                </td>
                <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-md tracking-wider ${currentStyle.badge}`}>
                        {currentStyle.label}
                    </span>
                </td>
                <td className="px-6 py-4">
                    <span className={`text-xs font-bold uppercase tracking-wider ${hasChildren ? 'text-emerald-600' : 'text-gray-300'}`}>
                        {children.length} Children
                    </span>
                </td>
                <td className="px-6 py-4 text-right">
                    <div className="flex gap-2 justify-end">
                        <Link
                            href={route('admin.categories.edit', cat.id)}
                            className="p-2 hover:bg-amber-50 rounded-xl text-amber-600 transition-colors"
                            title="Edit"
                        >
                            <i className="fa-solid fa-pen-to-square"></i>
                        </Link>
                        <button
                            type="button"
                            onClick={() => deleteCategory(cat)}
                            className="p-2 hover:bg-rose-50 rounded-xl text-rose-600 transition-colors"
                            title="Delete"
                        >
                            <i className="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>,
        ];

        if (isExpanded || search) {
            children.forEach((child) => {
                rows.push(...renderCategoryRows(child, depth + 1));
            });
        }

        return rows;
    };

    return (
        <AdminLayout title="Categories">
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Properties, Home Renovation &amp; Home Builder category hierarchy.
                        </p>
                    </div>
                    <Link
                        href={route('admin.categories.create')}
                        className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 shadow-sm"
                    >
                        <i className="fa-solid fa-plus text-xs"></i>
                        Add Category
                    </Link>
                </div>

                {/* Search */}
                <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm">
                    <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
                        <div className="relative flex-1 min-w-[220px]">
                            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search categories by name or slug..."
                                className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black"
                        >
                            Search
                        </button>
                        {search && (
                            <Link
                                href={route('admin.categories.index')}
                                onClick={() => setSearch('')}
                                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                            >
                                Reset
                            </Link>
                        )}
                    </form>
                </div>

                {/* Tree Table */}
                <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-6 py-3.5 font-semibold w-28">Image</th>
                                    <th className="px-6 py-3.5 font-semibold">Category</th>
                                    <th className="px-6 py-3.5 font-semibold">Level</th>
                                    <th className="px-6 py-3.5 font-semibold">Subcategories</th>
                                    <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-10 text-center text-gray-400">
                                            No categories found.
                                        </td>
                                    </tr>
                                ) : (
                                    categories.flatMap((cat) => renderCategoryRows(cat, 0))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Category?"
                message={`Are you sure you want to delete "${deleteTarget?.name || ''}"?`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </AdminLayout>
    );
}

