import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import UserAvatar from '@/Components/UserAvatar';
import ConfirmModal from '@/Components/ConfirmModal';

function isUserOnline(lastActiveAt) {
    if (!lastActiveAt) return false;
    const t = new Date(lastActiveAt).getTime();
    if (Number.isNaN(t)) return false;
    return Date.now() - t < 3 * 60 * 1000;
}

export default function ChatList({
    selectedId,
    onSelect,
    isAdminView = false,
    participantId = null,
}) {
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'important'
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchConversations = async () => {
        try {
            const params = {};
            if (isAdminView) params.admin_view = 1;
            if (participantId) params.participant_id = participantId;
            const res = await axios.get('/chat/conversations', { params });
            setConversations(Array.isArray(res.data?.conversations) ? res.data.conversations : []);
        } catch {
            // ignore transient errors
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConversations();
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') fetchConversations();
        }, 4000);
        window.addEventListener('focus', fetchConversations);
        window.addEventListener('xb-chat-updated', fetchConversations);
        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', fetchConversations);
            window.removeEventListener('xb-chat-updated', fetchConversations);
        };
    }, [isAdminView, participantId]);

    const toggleImportant = async (e, conv) => {
        e.stopPropagation();
        try {
            const res = await axios.post(`/chat/conversations/${conv.id}/important`);
            setConversations((prev) =>
                prev.map((c) => (c.id === conv.id ? { ...c, is_important: Boolean(res.data?.is_important) } : c))
            );
        } catch {
            // ignore
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await axios.delete(`/chat/conversations/${deleteTarget.id}`);
            setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
            if (Number(selectedId) === Number(deleteTarget.id)) {
                onSelect(null);
            }
            window.dispatchEvent(new Event('xb-chat-updated'));
        } catch {
            // ignore
        } finally {
            setDeleting(false);
            setDeleteTarget(null);
        }
    };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return conversations.filter((c) => {
            if (filter === 'unread' && !(c.unread_count > 0)) return false;
            if (filter === 'important' && !c.is_important) return false;
            if (!q) return true;
            const u1 = c.user_one?.name?.toLowerCase() || '';
            const u2 = c.user_two?.name?.toLowerCase() || '';
            const other = c.other_user?.name?.toLowerCase() || '';
            const prod = c.product?.title?.toLowerCase() || '';
            return u1.includes(q) || u2.includes(q) || other.includes(q) || prod.includes(q);
        });
    }, [conversations, search, filter]);

    return (
        <div className="flex flex-col h-full bg-white border-r border-gray-200">
            {/* Search & Filters */}
            <div className="p-4 border-b border-gray-100 space-y-3">
                <div className="relative">
                    <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search conversations..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 py-2 text-xs sm:text-sm focus:bg-white focus:border-black focus:outline-none"
                    />
                </div>

                {!isAdminView && (
                    <div className="flex items-center gap-1.5">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'unread', label: 'Unread' },
                            { id: 'important', label: 'Important' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                                    filter === tab.id
                                        ? 'bg-black text-white'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto no-scrollbar divide-y divide-gray-100">
                {loading ? (
                    <div className="p-8 text-center text-xs text-gray-400">Loading conversations...</div>
                ) : filtered.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-400">
                        No conversations found.
                    </div>
                ) : (
                    filtered.map((conv) => {
                        const active = Number(selectedId) === Number(conv.id);
                        const displayName = isAdminView
                            ? `${conv.user_one?.name || 'User'} ↔ ${conv.user_two?.name || 'User'}`
                            : conv.other_user?.name || 'User';
                        const online = !isAdminView && isUserOnline(conv.other_user?.last_active_at);
                        const lastMsg = conv.last_message;
                        const lastText = lastMsg
                            ? lastMsg.type === 'image'
                                ? '📷 Photo'
                                : lastMsg.type === 'file'
                                ? '📎 Attachment'
                                : lastMsg.body
                            : 'No messages yet';

                        return (
                            <div
                                key={conv.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => onSelect(conv.id)}
                                onKeyDown={(e) => e.key === 'Enter' && onSelect(conv.id)}
                                className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                                    active ? 'bg-gray-100/90' : 'hover:bg-gray-50'
                                }`}
                            >
                                <div className="relative shrink-0">
                                    <UserAvatar
                                        src={conv.other_user?.profile_pic}
                                        name={displayName}
                                        sizeClass="h-10 w-10"
                                        textSizeClass="text-xs"
                                    />
                                    {online && (
                                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-gray-900 truncate">
                                            {displayName}
                                        </span>
                                        <span className="text-[10px] text-gray-400 shrink-0">
                                            {conv.updated_at
                                                ? new Date(conv.updated_at).toLocaleTimeString([], {
                                                      hour: '2-digit',
                                                      minute: '2-digit',
                                                  })
                                                : ''}
                                        </span>
                                    </div>

                                    {(conv.product?.title || conv.buyer_request_offer?.buyer_request?.title) && (
                                        <div className="text-[11px] font-semibold text-blue-600 truncate mt-0.5">
                                            {conv.product?.title || conv.buyer_request_offer?.buyer_request?.title}
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between gap-2 mt-1">
                                        <p className="text-xs text-gray-500 truncate">{lastText}</p>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {conv.unread_count > 0 && (
                                                <span className="rounded-full bg-black text-white px-1.5 py-0.5 text-[10px] font-bold leading-none">
                                                    {conv.unread_count}
                                                </span>
                                            )}
                                            {!isAdminView && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => toggleImportant(e, conv)}
                                                        className={`text-xs ${
                                                            conv.is_important ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'
                                                        }`}
                                                        title="Mark Important"
                                                    >
                                                        <i className="fa-solid fa-star" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setDeleteTarget(conv);
                                                        }}
                                                        className="text-xs text-gray-300 hover:text-rose-500"
                                                        title="Delete Conversation"
                                                    >
                                                        <i className="fa-solid fa-trash" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Conversation?"
                message="This conversation will be removed from your inbox."
                confirmText="Yes, Delete"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => !deleting && setDeleteTarget(null)}
            />
        </div>
    );
}

