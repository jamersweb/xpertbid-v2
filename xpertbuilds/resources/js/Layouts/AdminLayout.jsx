import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AdminSidebar from '@/Components/Admin/AdminSidebar';

export default function AdminLayout({ children, title }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const { auth, flash } = usePage().props;
    const user = auth?.user;

    const handleLogout = () => {
        router.post(route('logout'));
    };

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const html = document.documentElement;
        const body = document.body;
        const prevHtmlOverflow = html.style.overflow;
        const prevBodyOverflow = body.style.overflow;
        html.style.overflow = 'hidden';
        body.style.overflow = 'hidden';
        return () => {
            html.style.overflow = prevHtmlOverflow;
            body.style.overflow = prevBodyOverflow;
        };
    }, []);

    return (
        <div className="admin-layout flex h-screen overflow-hidden bg-gray-50 text-gray-900">
            <Head title={`Admin - ${title}`} />

            <AdminSidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

            <div className={`flex min-h-0 min-w-0 flex-1 flex-col transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
                <header className="h-16 shrink-0 bg-white border-b border-gray-200 z-30 px-6 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
                            aria-label="Toggle sidebar"
                        >
                            <i className={`fa-solid ${isSidebarOpen ? 'fa-indent' : 'fa-outdent'} text-lg`}></i>
                        </button>
                        <Link
                            href="/"
                            className="text-xs font-semibold text-gray-500 hover:text-black flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-gray-100"
                        >
                            <i className="fa-solid fa-arrow-up-right-from-square text-[11px]"></i>
                            <span>Visit Website</span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative group">
                            <button
                                type="button"
                                className="flex items-center gap-2 p-1.5 hover:bg-gray-50 rounded-xl transition-colors border border-gray-100"
                            >
                                <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white font-bold text-sm">
                                    {user?.name?.charAt(0)?.toUpperCase() || 'A'}
                                </div>
                                <div className="text-left hidden md:block px-1">
                                    <p className="text-xs font-bold text-gray-900 leading-none">{user?.name || 'Admin'}</p>
                                    <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-tighter font-semibold">
                                        {user?.role || 'Administrator'}
                                    </p>
                                </div>
                                <i className="fa-solid fa-chevron-down text-[10px] text-gray-400 ms-1 me-1"></i>
                            </button>

                            <div className="absolute right-0 top-full pt-1 hidden min-w-[200px] group-hover:block z-50">
                                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                                    <div className="px-4 py-3 border-b border-gray-100">
                                        <p className="text-sm font-bold text-gray-900">{user?.name || 'Admin'}</p>
                                        <p className="text-xs text-gray-500 truncate">{user?.email || user?.phone}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="w-full text-left px-4 py-3 bg-white flex items-center gap-2 text-red-600 text-sm font-semibold hover:bg-red-50"
                                    >
                                        <i className="fa-solid fa-right-from-bracket"></i>
                                        Log Out
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-6">
                    {flash?.success && (
                        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
                            <i className="fa-solid fa-circle-check text-emerald-600"></i>
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-800 flex items-center gap-2">
                            <i className="fa-solid fa-circle-exclamation text-red-600"></i>
                            <span>{flash.error}</span>
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}

