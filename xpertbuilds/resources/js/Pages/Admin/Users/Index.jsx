import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';

export default function UsersIndex({ users, roles = [], filters = {} }) {
    const { auth } = usePage().props;
    const permissions = new Set(auth?.permissions || []);
    const isFullAdmin = ['admin', 'superadmin'].includes(String(auth?.user?.role || '').toLowerCase());
    const canCreate = isFullAdmin || permissions.has('user-create');
    const canEdit = isFullAdmin || permissions.has('user-edit');
    const canDelete = isFullAdmin || permissions.has('user-delete');

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [verifiedFilter, setVerifiedFilter] = useState(filters.verified || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: roles[0] || 'user',
        is_verified: false,
        is_corporate_verified: false,
    });

    const applyFilters = (next = {}) => {
        router.get(
            route('admin.users.index'),
            {
                search: next.search !== undefined ? next.search : search,
                role: next.role !== undefined ? next.role : roleFilter,
                verified: next.verified !== undefined ? next.verified : verifiedFilter,
            },
            { preserveState: true, replace: true }
        );
    };

    const openCreateModal = () => {
        setEditingUser(null);
        clearErrors();
        reset();
        setData({
            name: '',
            email: '',
            phone: '',
            password: '',
            role: 'user',
            is_verified: false,
            is_corporate_verified: false,
        });
        setModalOpen(true);
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        clearErrors();
        setData({
            name: user.name || '',
            email: user.email || '',
            phone: user.phone || '',
            password: '',
            role: user.role || 'user',
            is_verified: Boolean(user.is_verified),
            is_corporate_verified: Boolean(user.is_corporate_verified),
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingUser) {
            put(route('admin.users.update', editingUser.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            post(route('admin.users.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleDelete = (user) => {
        setDeleteTarget(user);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(route('admin.users.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminLayout title="Users">
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage users stored in the XpertBuilds database ({users.total} total).
                        </p>
                    </div>
                    {canCreate && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 shadow-sm"
                        >
                            <i className="fa-solid fa-plus text-xs"></i>
                            Add User
                        </button>
                    )}
                </div>

                {/* Search & Filters */}
                <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters();
                        }}
                        className="flex-1 min-w-[220px] flex gap-2"
                    >
                        <div className="relative flex-1">
                            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by name, email, phone, or SSO ID..."
                                className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-black focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black"
                        >
                            Search
                        </button>
                    </form>

                    <select
                        value={roleFilter}
                        onChange={(e) => {
                            setRoleFilter(e.target.value);
                            applyFilters({ role: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-black focus:outline-none"
                    >
                        <option value="">All Roles</option>
                        {roles.map((r) => (
                            <option key={r} value={r}>{r}</option>
                        ))}
                    </select>

                    <select
                        value={verifiedFilter}
                        onChange={(e) => {
                            setVerifiedFilter(e.target.value);
                            applyFilters({ verified: e.target.value });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-black focus:outline-none"
                    >
                        <option value="">All Status</option>
                        <option value="1">Verified</option>
                        <option value="0">Unverified</option>
                    </select>

                    {(search || roleFilter || verifiedFilter) && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setRoleFilter('');
                                setVerifiedFilter('');
                                applyFilters({ search: '', role: '', verified: '' });
                            }}
                            className="text-xs font-semibold text-gray-500 hover:text-black px-2 py-1"
                        >
                            Reset
                        </button>
                    )}
                </div>

                {/* Users Table */}
                <div className="rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-6 py-3.5 font-semibold">User</th>
                                    <th className="px-6 py-3.5 font-semibold">Email / Phone</th>
                                    <th className="px-6 py-3.5 font-semibold">Role</th>
                                    <th className="px-6 py-3.5 font-semibold">Account Type</th>
                                    <th className="px-6 py-3.5 font-semibold">Status</th>
                                    <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {users.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                                            No users match your filters.
                                        </td>
                                    </tr>
                                ) : (
                                    users.data.map((user) => (
                                        <tr key={user.id} className="hover:bg-gray-50/70">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-9 w-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                                        {user.name?.charAt(0)?.toUpperCase() || 'U'}
                                                    </div>
                                                    <div>
                                                        <Link
                                                            href={route('admin.users.show', user.id)}
                                                            className="font-semibold text-gray-900 hover:underline"
                                                        >
                                                            {user.name}
                                                        </Link>
                                                        <div className="text-xs text-gray-400">ID #{user.id}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-600">
                                                <div>{user.email || '—'}</div>
                                                <div className="text-xs text-gray-400">{user.phone || ''}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-800 capitalize">
                                                    {user.role}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-xs text-gray-500">
                                                {user.xpertbid_user_id ? `SSO (#${user.xpertbid_user_id})` : 'Local Account'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                        user.is_verified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                                    }`}
                                                >
                                                    {user.is_verified ? 'Verified' : 'Unverified'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Link
                                                        href={route('admin.users.show', user.id)}
                                                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-black"
                                                        title="View"
                                                    >
                                                        <i className="fa-solid fa-eye text-xs"></i>
                                                    </Link>
                                                    {canEdit && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(user)}
                                                            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-black"
                                                            title="Edit"
                                                        >
                                                            <i className="fa-solid fa-pen text-xs"></i>
                                                        </button>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(user)}
                                                            className="rounded-lg p-2 text-red-500 hover:bg-red-50 hover:text-red-700"
                                                            title="Delete"
                                                        >
                                                            <i className="fa-solid fa-trash text-xs"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {users.links?.length > 3 && (
                        <div className="px-6 py-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                            <span className="text-xs text-gray-500">
                                Showing {users.from || 0}–{users.to || 0} of {users.total}
                            </span>
                            <div className="flex flex-wrap gap-1">
                                {users.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveScroll
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                            link.active
                                                ? 'bg-black text-white'
                                                : link.url
                                                    ? 'text-gray-600 hover:bg-gray-100'
                                                    : 'text-gray-300 pointer-events-none'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Create / Edit Modal */}
            <Dialog open={modalOpen} onClose={() => setModalOpen(false)} className="relative z-50">
                <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <DialogPanel className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-gray-100">
                        <div className="flex items-center justify-between mb-4">
                            <DialogTitle className="text-lg font-bold text-gray-900">
                                {editingUser ? `Edit User: ${editingUser.name}` : 'Create New User'}
                            </DialogTitle>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 px-2 py-1"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                />
                                {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                    />
                                    {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Phone</label>
                                    <input
                                        type="text"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        placeholder="+923001234567"
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                    />
                                    {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                                        Password {editingUser && <span className="lowercase font-normal text-gray-400">(optional)</span>}
                                    </label>
                                    <input
                                        type="password"
                                        required={!editingUser}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder={editingUser ? 'Leave blank to keep' : 'Min 8 characters'}
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none"
                                    />
                                    {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Role</label>
                                    <select
                                        value={data.role}
                                        onChange={(e) => setData('role', e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm focus:border-black focus:outline-none"
                                    >
                                        {roles.map((r) => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                    {errors.role && <p className="text-xs text-red-600 mt-1">{errors.role}</p>}
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-6 pt-1">
                                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.is_verified}
                                        onChange={(e) => setData('is_verified', e.target.checked)}
                                        className="rounded border-gray-300 text-black focus:ring-black"
                                    />
                                    Verified User
                                </label>
                                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.is_corporate_verified}
                                        onChange={(e) => setData('is_corporate_verified', e.target.checked)}
                                        className="rounded border-gray-300 text-black focus:ring-black"
                                    />
                                    Corporate Verified
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-xl bg-black px-5 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </DialogPanel>
                </div>
            </Dialog>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete User?"
                message={`Are you sure you want to delete "${deleteTarget?.name || ''}"? This action cannot be undone.`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </AdminLayout>
    );
}

