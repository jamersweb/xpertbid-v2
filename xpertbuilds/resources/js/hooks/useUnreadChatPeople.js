import { useEffect, useState } from 'react';
import axios from 'axios';
import { usePage } from '@inertiajs/react';

export default function useUnreadChatPeople() {
    const { auth } = usePage().props;
    const isLoggedIn = Boolean(auth?.user);
    const [count, setCount] = useState(Number(auth?.chatUnreadPeople || 0));

    useEffect(() => {
        setCount(Number(auth?.chatUnreadPeople || 0));
    }, [auth?.chatUnreadPeople]);

    useEffect(() => {
        if (!isLoggedIn) {
            setCount(0);
            return undefined;
        }

        const fetchUnread = async () => {
            if (document.visibilityState === 'hidden') return;
            try {
                const res = await axios.get('/chat/unread-count');
                if (typeof res.data?.unread_people === 'number') {
                    setCount(res.data.unread_people);
                }
            } catch {
                // ignore transient network errors
            }
        };

        const interval = setInterval(fetchUnread, 15000);
        window.addEventListener('focus', fetchUnread);
        window.addEventListener('xb-chat-updated', fetchUnread);

        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', fetchUnread);
            window.removeEventListener('xb-chat-updated', fetchUnread);
        };
    }, [isLoggedIn]);

    return count;
}

