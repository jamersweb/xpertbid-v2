import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ConfirmModal from '@/Components/ConfirmModal';
import { Link, router, usePage } from '@inertiajs/react';

export default function UserShow({ user }) {
    const { auth } = usePage().props;
    const permissions = new Set(auth?.permissions || []);
    const isFullAdmin = ['admin', 'superadmin'].includes(String(auth?.user?.role || '').toLowerCase());
    const canDelete = isFullAdmin || permissions.has('user-delete');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleDelete = () => {
        setConfirmOpen(true);
    };

    const confirmDelete = () => {
        setDeleting(true);
        router.delete(route('admin.users.destroy', user.id), {
            onFinish: () => {
                setDeleting(false);
                setConfirmOpen(false);
            },
        });
    };

    return (
        <AdminLayout title={`User - ${user.name}`}>
            <div className="max-w-3xl space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <Link
                        href={route('admin.users.index')}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-black"
                    >
                        <i className="fa-solid fa-arrow-left text-xs"></i>
                        Back to Users
                    </Link>
                    {canDelete && (
                        <button
                            type="button"
                            onClick={handleDelete}
                            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                        >
                            <i className="fa-solid fa-trash text-xs"></i>
                            Delete User
                        </button>
                    )}
                </div>

                <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="h-14 w-14 rounded-2xl bg-black text-white flex items-center justify-center text-xl font-bold">
                            {user.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">{user.name}</h1>
                            <p className="text-sm text-gray-500">
                                Local ID #{user.id}
                                {user.xpertbid_user_id ? ` · XpertBid SSO #${user.xpertbid_user_id}` : ' · Local Account'}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 text-sm">
                        <div>
                            <div className="text-xs font-semibold uppercase text-gray-400 mb-1">Email</div>
                            <div className="font-medium text-gray-900">{user.email || '—'}</div>
                        </div>
                        <div>
                            <div className="text-xs font-semibold uppercase text-gray-400 mb-1">Phone</div>
                            <div className="font-medium text-gray-900">{user.phone || '—'}</div>
                        </div>
                        <div>
                            <div className="text-xs font-semibold uppercase text-gray-400 mb-1">Role</div>
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-800 capitalize">
                                {user.role}
                            </span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold uppercase text-gray-400 mb-1">Verification</div>
                            <div className="flex flex-wrap gap-2">
                                <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                        user.is_verified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                    }`}
                                >
                                    {user.is_verified ? 'Verified' : 'Unverified'}
                                </span>
                                {user.is_corporate_verified && (
                                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                        Corporate Verified
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmModal
                open={confirmOpen}
                title="Delete User?"
                message={`Are you sure you want to delete "${user.name}"? This action cannot be undone.`}
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setConfirmOpen(false)}
            />
        </AdminLayout>
    );
}

