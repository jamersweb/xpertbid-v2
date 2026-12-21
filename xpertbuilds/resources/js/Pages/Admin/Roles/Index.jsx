import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { router, useForm, usePage } from '@inertiajs/react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';

export default function RolesIndex({ roles = [], permissions = [] }) {
    const { auth } = usePage().props;
    const userPermissions = new Set(auth?.permissions || []);
    const isFullAdmin = ['admin', 'superadmin'].includes(String(auth?.user?.role || '').toLowerCase());
    const canCreate = isFullAdmin || userPermissions.has('role-create');
    const canEdit = isFullAdmin || userPermissions.has('role-edit');
    const canDelete = isFullAdmin || userPermissions.has('role-delete');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const { data, setData, post, put, processing, errors, clearErrors } = useForm({
        name: '',
        permissions: [],
    });

    const groupedPermissions = permissions.reduce((acc, perm) => {
        const group = perm.split('-')[0] || 'general';
        if (!acc[group]) acc[group] = [];
        acc[group].push(perm);
        return acc;
    }, {});

    const openCreateModal = () => {
        setEditingRole(null);
        clearErrors();
        setData({ name: '', permissions: [] });
        setModalOpen(true);
    };

    const openEditModal = (role) => {
        setEditingRole(role);
        clearErrors();
        setData({
            name: role.name,
            permissions: role.permissions || [],
        });
        setModalOpen(true);
    };

    const togglePermission = (perm) => {
        const current = new Set(data.permissions);
        if (current.has(perm)) {
            current.delete(perm);
        } else {
            current.add(perm);
        }
        setData('permissions', Array.from(current));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingRole) {
            put(route('admin.roles.update', editingRole.id), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            post(route('admin.roles.store'), {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleDelete = (role) => {
        setDeleteTarget(role);
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(route('admin.roles.destroy', deleteTarget.id), {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminLayout title="Roles & Permissions">
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Roles &amp; Permissions</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Define independent access roles and permissions for XpertBuilds Admin Panel.
                        </p>
                    </div>
                    {canCreate && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 shadow-sm"
                        >
                            <i className="fa-solid fa-plus text-xs"></i>
                            Add Role
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {roles.map((role) => {
                        const isProtected = ['superadmin', 'admin', 'user'].includes(role.name.toLowerCase());
                        return (
                            <div
                                key={role.id}
                                className="rounded-2xl bg-white border border-gray-100 p-5 shadow-sm flex flex-col justify-between gap-4"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                        <div className="flex items-center gap-2">
                                            <span className="h-9 w-9 rounded-xl bg-gray-900 text-white flex items-center justify-center text-xs">
                                                <i className="fa-solid fa-user-shield"></i>
                                            </span>
                                            <div>
                                                <h2 className="font-bold text-gray-900 capitalize">{role.name}</h2>
                                                <p className="text-xs text-gray-400">{role.users_count} user(s)</p>
                                            </div>
                                        </div>
                                        {isProtected && (
                                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
                                                Core
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                        {role.permissions.length === 0 ? (
                                            <span className="text-xs text-gray-400 italic">No permissions assigned</span>
                                        ) : (
                                            role.permissions.map((perm) => (
                                                <span
                                                    key={perm}
                                                    className="rounded-md bg-gray-50 border border-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-700"
                                                >
                                                    {perm}
                                                </span>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                                    {canEdit && (
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(role)}
                                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                        >
                                            Edit Permissions
                                        </button>
                                    )}
                                    {canDelete && !isProtected && (
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(role)}
                                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                        >
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <Dialog open={modalOpen} onClose={() => setModalOpen(false)} className="relative z-50">
                <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <DialogPanel className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-gray-100">
                        <div className="flex items-center justify-between mb-4">
                            <DialogTitle className="text-lg font-bold text-gray-900">
                                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Role'}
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
                                <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">Role Name</label>
                                <input
                                    type="text"
                                    required
                                    disabled={editingRole && ['superadmin', 'admin', 'user'].includes(editingRole.name.toLowerCase())}
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. moderator"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-black focus:outline-none disabled:bg-gray-50"
                                />
                                {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                            </div>

                            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                                <label className="block text-xs font-semibold uppercase text-gray-600">Permissions</label>
                                {Object.entries(groupedPermissions).map(([group, perms]) => (
                                    <div key={group} className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
                                        <div className="text-xs font-bold uppercase text-gray-500 mb-2">{group}</div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {perms.map((perm) => (
                                                <label key={perm} className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={data.permissions.includes(perm)}
                                                        onChange={() => togglePermission(perm)}
                                                        className="rounded border-gray-300 text-black focus:ring-black"
                                                    />
                                                    <span>{perm}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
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
                                    {processing ? 'Saving...' : editingRole ? 'Save Role' : 'Create Role'}
                                </button>
                            </div>
                        </form>
                    </DialogPanel>
                </div>
            </Dialog>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Role?"
                message={`Are you sure you want to delete role "${deleteTarget?.name || ''}"?`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </AdminLayout>
    );
}

