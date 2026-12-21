import React, { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ChatList from '@/Components/Chat/ChatList';
import ChatWindow from '@/Components/Chat/ChatWindow';
import { usePage } from '@inertiajs/react';

export default function AdminChatIndex({ initialConversationId = null }) {
    const { auth } = usePage().props;
    const permissions = new Set(auth?.permissions || []);
    const isFullAdmin = ['admin', 'superadmin'].includes(String(auth?.user?.role || '').toLowerCase());
    const canExport = isFullAdmin || permissions.has('chat-export');

    const [selectedId, setSelectedId] = useState(initialConversationId);
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const exportUrl = (() => {
        const params = new URLSearchParams();
        if (fromDate) params.set('from', fromDate);
        if (toDate) params.set('to', toDate);
        const q = params.toString();
        return `${route('admin.chat.export')}${q ? `?${q}` : ''}`;
    })();

    return (
        <AdminLayout title="Chat Moderation">
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Chat Moderation</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Monitor buyer-seller conversations, reply as Admin, and export chat logs.
                        </p>
                    </div>

                    {canExport && (
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                            />
                            <span className="text-xs text-gray-400">to</span>
                            <input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                            />
                            <a
                                href={exportUrl}
                                className="inline-flex items-center gap-2 rounded-xl bg-black hover:bg-gray-800 px-4 py-2 text-xs font-semibold text-white"
                            >
                                <i className="fa-solid fa-file-csv" />
                                Export CSV
                            </a>
                        </div>
                    )}
                </div>

                <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden h-[calc(100vh-210px)] min-h-[520px] flex">
                    <div className={`w-full md:w-80 lg:w-96 shrink-0 h-full ${selectedId ? 'hidden md:block' : 'block'}`}>
                        <ChatList selectedId={selectedId} onSelect={setSelectedId} isAdminView />
                    </div>
                    <div className={`flex-1 h-full min-w-0 ${selectedId ? 'block' : 'hidden md:flex'}`}>
                        <ChatWindow conversationId={selectedId} onBack={() => setSelectedId(null)} isAdminView />
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

