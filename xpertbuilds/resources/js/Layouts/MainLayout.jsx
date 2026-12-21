import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import AuthModal from '@/Components/AuthModal';

export default function MainLayout({ children }) {
    const { auth, sso, flash } = usePage().props;
    const user = auth?.user;
    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [authMode, setAuthMode] = useState('login');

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

    const handleLogout = () => {
        sessionStorage.removeItem('xb_sso_checked_at');
        router.post('/logout');
    };

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
            <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                        <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-slate-900">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-extrabold">
                                XB
                            </span>
                            <span>XpertBuilds</span>
                        </Link>
                        <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
                            <Link href="/" className="hover:text-blue-600 transition-colors">
                                Home
                            </Link>
                            <span className="text-slate-400 cursor-default">Properties</span>
                            <span className="text-slate-400 cursor-default">Renovation &amp; Build</span>
                            <span className="text-slate-400 cursor-default">Buyer Requests</span>
                        </nav>
                    </div>

                    <div className="flex items-center gap-3">
                        {user ? (
                            <div className="flex items-center gap-3">
                                {auth?.canAccessAdmin && (
                                    <Link
                                        href="/admin"
                                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                    >
                                        Admin Panel
                                    </Link>
                                )}
                                <div className="text-right hidden sm:block">
                                    <div className="text-sm font-semibold text-slate-800">{user.name}</div>
                                    <div className="text-xs text-slate-500">
                                        {user.email || user.phone}
                                        {user.is_verified ? ' · Verified' : ''}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => openAuth('login')}
                                    className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    Login
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openAuth('register')}
                                    className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
                                >
                                    Register
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {flash?.error && (
                <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
                    <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
                        {flash.error}
                    </div>
                </div>
            )}

            <main className="flex-1">{children}</main>

            <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
                &copy; {new Date().getFullYear()} XpertBuilds &middot; Powered by XpertBid
            </footer>

            <AuthModal
                isOpen={authModalOpen}
                onClose={() => setAuthModalOpen(false)}
                initialMode={authMode}
            />
        </div>
    );
}
