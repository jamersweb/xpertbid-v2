import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';

export default function Index({ blogs }) {
    const [deleteTarget, setDeleteTarget] = useState(null);
    const items = blogs?.data || [];
    const links = blogs?.links || [];

    const handleDelete = () => {
        if (!deleteTarget) return;
        router.delete(route('admin.blogs.destroy', deleteTarget.id), {
            onFinish: () => setDeleteTarget(null),
        });
    };

    return (
        <AdminLayout title="Blog Management">
            <Head title="Admin · Blogs" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-extrabold text-gray-900">Blog Management</h1>
                        <p className="text-sm text-gray-500">Create, edit, and publish SEO-ready blog articles.</p>
                    </div>
                    <Link
                        href={route('admin.blogs.create')}
                        className="rounded-xl bg-black hover:bg-gray-800 text-white px-4 py-2.5 text-xs font-bold"
                    >
                        + Add New Blog
                    </Link>
                </div>

                <div className="rounded-2xl bg-white border border-gray-200 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Image</th>
                                <th className="px-4 py-3">Title &amp; Slug</th>
                                <th className="px-4 py-3">Author</th>
                                <th className="px-4 py-3">Created</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                                        No blogs found. Click &ldquo;Add New Blog&rdquo; to publish your first article.
                                    </td>
                                </tr>
                            ) : (
                                items.map((blog) => (
                                    <tr key={blog.id} className="hover:bg-gray-50/60">
                                        <td className="px-4 py-3">
                                            <img
                                                src={blog.image ? `/${blog.image}` : '/assets/images/newwban1.webp'}
                                                alt={blog.title}
                                                className="h-12 w-16 rounded-lg object-cover border border-gray-200"
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-bold text-gray-900">{blog.title}</div>
                                            <div className="text-xs text-gray-400">/{blog.slug}</div>
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">{blog.user?.name || 'Admin'}</td>
                                        <td className="px-4 py-3 text-xs text-gray-500">
                                            {new Date(blog.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center justify-end gap-1">
                                                <a
                                                    href={route('blogs.show', blog.slug)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title="View"
                                                    aria-label="View blog"
                                                    className="p-2 hover:bg-blue-50 rounded-xl text-blue-600 transition-colors"
                                                >
                                                    <i className="fa-solid fa-eye" aria-hidden="true" />
                                                </a>
                                                <Link
                                                    href={route('admin.blogs.edit', blog.id)}
                                                    title="Edit"
                                                    aria-label="Edit blog"
                                                    className="p-2 hover:bg-amber-50 rounded-xl text-amber-600 transition-colors"
                                                >
                                                    <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget(blog)}
                                                    title="Delete"
                                                    aria-label="Delete blog"
                                                    className="p-2 hover:bg-rose-50 rounded-xl text-rose-600 transition-colors cursor-pointer"
                                                >
                                                    <i className="fa-solid fa-trash" aria-hidden="true" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {links.length > 3 && (
                    <div className="flex flex-wrap justify-center gap-2">
                        {links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                    link.active
                                        ? 'bg-black text-white'
                                        : link.url
                                            ? 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                                            : 'bg-gray-100 text-gray-400 pointer-events-none'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Blog"
                message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
                confirmText="Delete"
                variant="danger"
            />
        </AdminLayout>
    );
}

