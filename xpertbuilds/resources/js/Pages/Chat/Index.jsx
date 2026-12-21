import React, { useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import ChatList from '@/Components/Chat/ChatList';
import ChatWindow from '@/Components/Chat/ChatWindow';

export default function ChatIndex({ openConversationId = null }) {
    const [selectedId, setSelectedId] = useState(openConversationId);

    return (
        <AppLayout title="Messages">
            <div className="bg-[#F4F6F9] py-4 sm:py-6">
                <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
                    <div className="rounded-2xl bg-white border border-gray-200 shadow-xs overflow-hidden h-[calc(100vh-140px)] min-h-[520px] flex">
                        <div className={`w-full md:w-80 lg:w-96 shrink-0 h-full ${selectedId ? 'hidden md:block' : 'block'}`}>
                            <ChatList selectedId={selectedId} onSelect={setSelectedId} />
                        </div>
                        <div className={`flex-1 h-full min-w-0 ${selectedId ? 'block' : 'hidden md:flex'}`}>
                            <ChatWindow conversationId={selectedId} onBack={() => setSelectedId(null)} />
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

