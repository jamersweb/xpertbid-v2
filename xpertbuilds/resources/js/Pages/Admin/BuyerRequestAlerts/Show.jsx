import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function Show({ log }) {
    return (
        <AdminLayout title={`Alert Log #${log.id}`}>
            <Head title={`Admin · Alert Log #${log.id}`} />

            <div className="space-y-5 max-w-3xl">
                <div className="flex items-center justify-between gap-3">
                    <Link href={route('admin.buyer-request-alerts.index')} className="text-xs font-semibold text-gray-500 hover:underline">
                        &larr; Back to Alert Logs
                    </Link>
                    {log.status !== 'sent' && (
                        <button
                            type="button"
                            onClick={() => router.post(route('admin.buyer-request-alerts.resend', log.id))}
                            className="rounded-xl bg-black text-white px-4 py-2 text-xs font-bold cursor-pointer"
                        >
                            Resend Alert
                        </button>
                    )}
                </div>

                <div className="rounded-2xl bg-white border border-gray-200 p-6 space-y-4 text-sm">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <div className="text-xs text-gray-400">Channel</div>
                            <div className="font-bold uppercase">{log.channel}</div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-400">Status</div>
                            <div className="font-bold uppercase">{log.status}</div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-400">Recipient</div>
                            <div className="font-semibold">{log.user?.name || '-'}</div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-400">Destination</div>
                            <div className="font-semibold">{log.destination || '-'}</div>
                        </div>
                    </div>

                    <div>
                        <div className="text-xs text-gray-400">Subject</div>
                        <div className="font-bold">{log.subject || '-'}</div>
                    </div>

                    <div>
                        <div className="text-xs text-gray-400">Body</div>
                        <p className="text-gray-700 mt-1 whitespace-pre-line">{log.body || '-'}</p>
                    </div>

                    {log.failure_reason && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                            <strong>Reason:</strong> {log.failure_reason}
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}

