import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, usePage } from '@inertiajs/react';
import UserAvatar from '@/Components/UserAvatar';

const QUICK_REPLIES = [
    'Is this still available?',
    "What's your best price?",
    'Can you share more details?',
];

export default function ChatWindow({ conversationId, onBack, isAdminView = false }) {
    const { auth } = usePage().props;
    const currentUserId = Number(auth?.user?.id || 0);

    const [conversation, setConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [body, setBody] = useState('');
    const [attachment, setAttachment] = useState(null);
    const [sending, setSending] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);

    const fetchMessages = async (silent = false) => {
        if (!conversationId) return;
        if (!silent) setLoading(true);
        try {
            const params = isAdminView ? { admin_view: 1 } : {};
            const res = await axios.get(`/chat/conversations/${conversationId}`, { params });
            setConversation(res.data?.conversation || null);
            setMessages(Array.isArray(res.data?.messages) ? res.data.messages : []);
            window.dispatchEvent(new Event('xb-chat-updated'));
        } catch {
            // ignore transient errors
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        if (!conversationId) {
            setConversation(null);
            setMessages([]);
            return undefined;
        }

        fetchMessages(false);

        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchMessages(true);
            }
        }, 3000);

        let echoChannel = null;
        if (typeof window !== 'undefined' && window.Echo) {
            try {
                echoChannel = window.Echo.private(`chat.${conversationId}`).listen('MessageSent', (e) => {
                    if (e?.message) {
                        setMessages((prev) =>
                            prev.some((m) => m.id === e.message.id) ? prev : [...prev, e.message]
                        );
                        window.dispatchEvent(new Event('xb-chat-updated'));
                    }
                });
            } catch {
                // ignore if Echo not connected
            }
        }

        return () => {
            clearInterval(interval);
            if (echoChannel && window.Echo) {
                try {
                    window.Echo.leave(`chat.${conversationId}`);
                } catch {
                    // ignore
                }
            }
        };
    }, [conversationId, isAdminView]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length]);

    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!conversationId || sending) return;
        if (!body.trim() && !attachment) return;

        setSending(true);
        setErrorMsg('');

        const fd = new FormData();
        fd.append('conversation_id', String(conversationId));
        if (body.trim()) fd.append('body', body.trim());
        if (attachment) fd.append('attachment', attachment);

        try {
            const res = await axios.post('/chat/messages', fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            if (res.data?.message) {
                setMessages((prev) =>
                    prev.some((m) => m.id === res.data.message.id) ? prev : [...prev, res.data.message]
                );
            }
            setBody('');
            setAttachment(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            window.dispatchEvent(new Event('xb-chat-updated'));
        } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Failed to send message.');
        } finally {
            setSending(false);
        }
    };

    if (!conversationId) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-gray-50/50 p-8 text-center">
                <div className="h-16 w-16 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mb-4">
                    <i className="fa-regular fa-comments text-2xl" />
                </div>
                <h3 className="text-base font-bold text-gray-900">Select a conversation</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-xs">
                    Choose a chat from the left to view messages or reply in real time.
                </p>
            </div>
        );
    }

    const otherUser = conversation?.other_user;
    const product = conversation?.product;
    const offer = conversation?.buyer_request_offer;
    const buyerRequest = offer?.buyer_request;
    const productImg = Array.isArray(product?.images) && product.images[0] ? product.images[0] : '/assets/images/newwban1.webp';
    const requestImg = buyerRequest?.images?.[0]?.url || '/assets/images/newwban1.webp';
    const productPrice = product?.list_type === 'auction' ? product?.minimum_bid : product?.price;

    return (
        <div className="flex-1 flex flex-col h-full bg-white min-w-0">
            {/* Admin Observation Mode Banner */}
            {isAdminView && (
                <div className="bg-gray-900 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between">
                    <span>
                        <i className="fa-solid fa-shield-halved mr-1.5 text-amber-400" />
                        Admin Observation Mode · {conversation?.user_one?.name} ↔ {conversation?.user_two?.name}
                    </span>
                </div>
            )}

            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    {onBack && (
                        <button
                            type="button"
                            onClick={onBack}
                            className="md:hidden h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-700"
                        >
                            <i className="fa-solid fa-chevron-left text-xs" />
                        </button>
                    )}
                    <UserAvatar
                        src={otherUser?.profile_pic}
                        name={otherUser?.name || 'User'}
                        sizeClass="h-9 w-9"
                        textSizeClass="text-xs"
                    />
                    <div className="min-w-0">
                        <div className="text-sm font-bold text-gray-900 truncate">
                            {isAdminView
                                ? `${conversation?.user_one?.name || 'User'} & ${conversation?.user_two?.name || 'User'}`
                                : otherUser?.name || 'User'}
                        </div>
                        <div className="text-[11px] text-gray-500">
                            {otherUser?.last_active_at &&
                            Date.now() - new Date(otherUser.last_active_at).getTime() < 3 * 60 * 1000
                                ? 'Online'
                                : 'Active recently'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Product or Buyer Request Context Bar */}
            {product && (
                <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <img
                            src={productImg}
                            alt={product.title}
                            className="h-10 w-12 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0">
                            <div className="text-xs font-bold text-gray-900 truncate">{product.title}</div>
                            <div className="text-[11px] font-semibold text-emerald-700">
                                {Number(productPrice || 0).toLocaleString()} PKR
                            </div>
                        </div>
                    </div>
                    <Link
                        href={route('product.show', product.slug)}
                        className="rounded-lg border border-gray-300 bg-white hover:bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-800 shrink-0"
                    >
                        View
                    </Link>
                </div>
            )}

            {!product && buyerRequest && (
                <div className="px-4 py-2.5 bg-sky-50/70 border-b border-sky-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <img
                            src={requestImg}
                            alt={buyerRequest.title}
                            className="h-10 w-12 rounded-lg object-cover border border-sky-200 shrink-0"
                        />
                        <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase text-sky-700">Buyer Request Offer</div>
                            <div className="text-xs font-bold text-gray-900 truncate">{buyerRequest.title}</div>
                            <div className="text-[11px] font-semibold text-emerald-700">
                                Offer: {Number(offer.price || 0).toLocaleString()} PKR
                            </div>
                        </div>
                    </div>
                    <Link
                        href={route('buyer-requests.show', buyerRequest.slug)}
                        className="rounded-lg border border-sky-300 bg-white hover:bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 shrink-0"
                    >
                        View
                    </Link>
                </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3 bg-[#F8FAFC]">
                {loading ? (
                    <div className="text-center text-xs text-gray-400 py-8">Loading messages...</div>
                ) : messages.length === 0 ? (
                    <div className="text-center text-xs text-gray-400 py-8">
                        No messages yet. Say hello!
                    </div>
                ) : (
                    messages.map((m) => {
                        const isMine = Number(m.sender_id) === currentUserId;
                        const senderRole = String(m.sender?.role || '').toLowerCase();
                        const isAdminReply = ['admin', 'superadmin'].includes(senderRole) &&
                            Number(m.sender_id) !== Number(conversation?.user_one?.id) &&
                            Number(m.sender_id) !== Number(conversation?.user_two?.id);

                        return (
                            <div
                                key={m.id}
                                className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                            >
                                {!isMine && (
                                    <UserAvatar
                                        src={m.sender?.profile_pic}
                                        name={m.sender?.name || 'User'}
                                        sizeClass="h-7 w-7"
                                        textSizeClass="text-[10px]"
                                    />
                                )}

                                <div
                                    className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm shadow-2xs ${
                                        isAdminReply
                                            ? 'bg-gray-900 text-white'
                                            : isMine
                                            ? 'bg-black text-white rounded-br-xs'
                                            : 'bg-white border border-gray-200 text-gray-900 rounded-bl-xs'
                                    }`}
                                >
                                    {isAdminReply && (
                                        <div className="text-[10px] font-bold text-amber-400 mb-0.5">
                                            {m.sender?.name} (Admin)
                                        </div>
                                    )}

                                    {m.type === 'image' && m.attachment_path && (
                                        <a
                                            href={m.attachment_path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block mb-1.5"
                                        >
                                            <img
                                                src={m.attachment_path}
                                                alt="Attachment"
                                                className="max-h-56 rounded-xl object-cover"
                                            />
                                        </a>
                                    )}

                                    {m.type === 'file' && m.attachment_path && (
                                        <a
                                            href={m.attachment_path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold mb-1.5 ${
                                                isMine ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-800'
                                            }`}
                                        >
                                            <i className="fa-solid fa-file-arrow-down" />
                                            <span className="truncate max-w-[180px]">
                                                {m.attachment_path.split('/').pop()}
                                            </span>
                                        </a>
                                    )}

                                    {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}

                                    <div
                                        className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                                            isMine || isAdminReply ? 'text-gray-300' : 'text-gray-400'
                                        }`}
                                    >
                                        <span>
                                            {m.created_at
                                                ? new Date(m.created_at).toLocaleTimeString([], {
                                                      hour: '2-digit',
                                                      minute: '2-digit',
                                                  })
                                                : ''}
                                        </span>
                                        {isMine && (
                                            <i
                                                className={`fa-solid ${
                                                    m.is_read ? 'fa-check-double text-sky-400' : 'fa-check'
                                                }`}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </div>

            {/* Quick Replies + Composer */}
            <div className="border-t border-gray-200 bg-white p-3 sm:p-4 space-y-2.5">
                {!isAdminView && (
                    <div className="flex flex-wrap gap-1.5">
                        {QUICK_REPLIES.map((txt) => (
                            <button
                                key={txt}
                                type="button"
                                onClick={() => setBody(txt)}
                                className="rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 px-3 py-1 text-[11px] font-medium text-gray-700"
                            >
                                {txt}
                            </button>
                        ))}
                    </div>
                )}

                {attachment && (
                    <div className="flex items-center justify-between rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs text-blue-800">
                        <span className="truncate">{attachment.name}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setAttachment(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className="text-rose-600 font-bold ml-2"
                        >
                            ✕
                        </button>
                    </div>
                )}

                {errorMsg && <div className="text-xs text-rose-600 font-medium">{errorMsg}</div>}

                <form onSubmit={sendMessage} className="flex items-center gap-2">
                    <label
                        className="h-10 w-10 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-600 shrink-0 cursor-pointer"
                        title="Attach file or image (max 15MB)"
                    >
                        <i className="fa-solid fa-paperclip text-sm" />
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (file.size > 15 * 1024 * 1024) {
                                    setErrorMsg('Attachment must be 15 MB or smaller.');
                                    e.target.value = '';
                                    return;
                                }
                                setErrorMsg('');
                                setAttachment(file);
                            }}
                        />
                    </label>

                    <input
                        type="text"
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder={isAdminView ? 'Send message as Admin...' : 'Type your message...'}
                        className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:bg-white focus:border-black focus:outline-none"
                    />

                    <button
                        type="submit"
                        disabled={sending || (!body.trim() && !attachment)}
                        className="h-10 px-5 rounded-xl bg-black hover:bg-gray-800 text-white text-sm font-semibold disabled:opacity-40 shrink-0"
                    >
                        <i className="fa-solid fa-paper-plane" />
                    </button>
                </form>
            </div>
        </div>
    );
}

