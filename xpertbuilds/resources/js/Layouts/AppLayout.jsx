import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import Header from '@/Components/Header';
import Footer from '@/Components/Footer';
import MobileBottomNav from '@/Components/MobileBottomNav';
import AuthModal from '@/Components/AuthModal';
import { AuthModalProvider } from '@/Contexts/AuthModalContext';

export default function AppLayout({ children, title = 'XpertBuilds', onSearch }) {
    const { auth, sso, flash } = usePage().props;
    const user = auth?.user;
    const xpertbidUrl = sso?.xpertbidUrl || 'https://xpertbid.com';

    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [authMode, setAuthMode] = useState('login');
    const [currency, setCurrency] = useState('PKR');
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success, id: Date.now() });
        } else if (flash?.error) {
            setToast({ type: 'error', message: flash.error, id: Date.now() });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const handleOpenAuth = (e) => {
            const nextMode = e?.detail === 'register' ? 'register' : 'login';
            setAuthMode(nextMode);
            setAuthModalOpen(true);
        };
        const handleToast = (e) => {
            const detail = e?.detail || {};
            if (detail.message) {
                setToast({
                    type: detail.type === 'error' ? 'error' : 'success',
                    message: detail.message,
                    id: Date.now(),
                });
            }
        };
        window.addEventListener('xb-open-auth', handleOpenAuth);
        window.addEventListener('xb-toast', handleToast);
        return () => {
            window.removeEventListener('xb-open-auth', handleOpenAuth);
            window.removeEventListener('xb-toast', handleToast);
        };
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const saved = localStorage.getItem('xb_currency');
        if (saved && ['PKR', 'AED', 'USD'].includes(saved)) {
            setCurrency(saved);
        }
    }, []);

    const handleCurrencyChange = (next) => {
        setCurrency(next);
        if (typeof window !== 'undefined') {
            localStorage.setItem('xb_currency', next);
        }
    };

    // Background silent SSO sync (no full-page reload/redirect) on mount and tab focus
    useEffect(() => {
        if (typeof window === 'undefined') return;

        let inFlight = false;

        const runSilentBackgroundCheck = async () => {
            if (inFlight || user) return;
            const last = Number(sessionStorage.getItem('xb_sso_checked_at') || 0);
            if (Date.now() - last < 3000) return;

            inFlight = true;
            sessionStorage.setItem('xb_sso_checked_at', String(Date.now()));

            try {
                const { data: challenge } = await window.axios.get('/sso/silent-challenge');
                if (challenge?.already_authenticated) {
                    router.reload({ only: ['auth', 'sso'], preserveState: true, preserveScroll: true });
                    return;
                }
                if (!challenge?.xpertbid_url || !challenge?.code_challenge) return;

                const statusUrl = new URL(`${challenge.xpertbid_url}/sso/session-status`);
                statusUrl.searchParams.set('client_id', challenge.client_id);
                statusUrl.searchParams.set('redirect_uri', challenge.redirect_uri);
                statusUrl.searchParams.set('code_challenge', challenge.code_challenge);

                const res = await fetch(statusUrl.toString(), {
                    method: 'GET',
                    credentials: 'include',
                    headers: { Accept: 'application/json' },
                });

                if (!res.ok) return;
                const statusData = await res.json();
                if (!statusData?.authenticated || !statusData?.code) return;

                const { data: exchange } = await window.axios.post('/sso/silent-exchange', {
                    code: statusData.code,
                });

                if (exchange?.authenticated) {
                    router.reload({ only: ['auth', 'sso'], preserveState: true, preserveScroll: true });
                }
            } catch {
                // Silent check stays silent on network/CORS errors
            } finally {
                inFlight = false;
            }
        };

        if (!user) {
            runSilentBackgroundCheck();
        }

        const onFocusOrVisible = () => {
            if (document.visibilityState && document.visibilityState !== 'visible') return;

            if (user) {
                const lastReload = Number(sessionStorage.getItem('xb_auth_reload_at') || 0);
                if (Date.now() - lastReload < 2000) return;
                sessionStorage.setItem('xb_auth_reload_at', String(Date.now()));
                router.reload({ only: ['auth', 'sso'], preserveState: true, preserveScroll: true });
            } else {
                runSilentBackgroundCheck();
            }
        };

        document.addEventListener('visibilitychange', onFocusOrVisible);
        window.addEventListener('focus', onFocusOrVisible);
        return () => {
            document.removeEventListener('visibilitychange', onFocusOrVisible);
            window.removeEventListener('focus', onFocusOrVisible);
        };
    }, [user]);

    const openAuth = (mode) => {
        setAuthMode(mode);
        setAuthModalOpen(true);
    };

    return (
        <AuthModalProvider onOpen={openAuth}>
            <Head title={title} />
            <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
                {/* Top Brand Strip matching xpertbid-v2 */}
                <div className="bg-white">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-[15px] flex items-center justify-between gap-4">
                        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
                            <a
                                href={xpertbidUrl}
                                className="inline-flex items-center shrink-0"
                                aria-label="XpertBid Main"
                            >
                                <img
                                    src="/assets/images/header-logo.png"
                                    alt="XpertBid"
                                    className="h-10 w-auto object-contain ml-2"
                                />
                            </a>
                        </div>

                        <div className="relative inline-flex items-center shrink-0">
                            <select
                                value={currency}
                                onChange={(e) => handleCurrencyChange(e.target.value)}
                                aria-label="Select currency"
                                className="appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-8 py-1.5 text-xs font-semibold text-gray-800 hover:border-gray-300 focus:border-gray-400 focus:outline-none"
                            >
                                <option value="PKR">PKR</option>
                                <option value="AED">AED</option>
                                <option value="USD">USD</option>
                            </select>
                            <i className="fa-solid fa-chevron-down text-[10px] text-gray-400 pointer-events-none absolute right-2.5" />
                        </div>
                    </div>
                </div>

                <Header onSearchFocus={onSearch} />

                <main className="flex-1">{children}</main>

                <Footer />
                <MobileBottomNav />

                {/* Bottom-Left 3-second Toast Notification */}
                {toast && (
                    <div
                        key={toast.id}
                        role="status"
                        aria-live="polite"
                        className={`fixed bottom-20 sm:bottom-5 left-4 sm:left-6 z-50 max-w-sm rounded-xl px-4 py-3 shadow-2xl flex items-center gap-3 text-sm font-medium transition-all ${
                            toast.type === 'success'
                                ? 'bg-[#23262F] text-white border border-emerald-500/40'
                                : 'bg-rose-600 text-white border border-rose-400/40'
                        }`}
                    >
                        <i
                            className={`fa-solid ${
                                toast.type === 'success'
                                    ? 'fa-circle-check text-emerald-400'
                                    : 'fa-circle-exclamation text-white'
                            } text-base shrink-0`}
                            aria-hidden="true"
                        />
                        <span className="flex-1 leading-snug">{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            aria-label="Dismiss notification"
                            className="text-white/70 hover:text-white ml-1 cursor-pointer"
                        >
                            <i className="fa-solid fa-xmark text-xs" />
                        </button>
                    </div>
                )}

                <AuthModal
                    isOpen={authModalOpen}
                    onClose={() => setAuthModalOpen(false)}
                    initialMode={authMode}
                />
            </div>
        </AuthModalProvider>
    );
}

