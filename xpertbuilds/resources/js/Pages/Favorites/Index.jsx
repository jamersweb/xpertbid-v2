import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import MarketplaceCard from '@/Components/Marketplace/MarketplaceCard';

export default function Index({ favorites = [] }) {
    return (
        <AppLayout title="My Favorites">
            <Head title="My Favorites | XpertBuilds" />

            <div className="bg-[#F7F8F9] min-h-screen py-8 sm:py-10">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between gap-3 mb-6">
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#23262F] tracking-tight">
                                My Favorites
                            </h1>
                            <span className="inline-flex items-center rounded-full bg-white border border-[#ECEFF2] px-3 py-0.5 text-xs font-semibold text-slate-600">
                                {favorites.length} {favorites.length === 1 ? 'item' : 'items'}
                            </span>
                        </div>
                    </div>

                    {favorites.length === 0 ? (
                        <div className="text-center py-16 bg-white rounded-2xl shadow-xs border border-[#ECEFF2] px-4">
                            <div className="mb-4 flex justify-center">
                                <span className="h-16 w-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-400">
                                    <i className="fa-regular fa-heart text-3xl" aria-hidden="true" />
                                </span>
                            </div>
                            <h2 className="text-xl font-bold text-[#23262F] mb-1.5">No Favorites Yet</h2>
                            <p className="text-sm text-slate-500 mb-6">
                                Items you&apos;ve liked will appear here for quick access.
                            </p>
                            <Link
                                href="/marketplace"
                                className="inline-flex items-center gap-2 rounded-full bg-[#23262F] hover:bg-black text-white px-6 py-2.5 text-sm font-bold transition-colors"
                            >
                                Discover Auctions
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                            {favorites.map((item) => (
                                <MarketplaceCard key={item.id} item={item} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

