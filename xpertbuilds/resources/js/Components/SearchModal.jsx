import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, router } from '@inertiajs/react';

export default function SearchModal({ isOpen, onClose, initialQuery = '' }) {
    const [query, setQuery] = useState(initialQuery);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            setTimeout(() => inputRef.current?.focus(), 60);
        } else {
            document.body.style.overflow = '';
            setQuery('');
            setResults([]);
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            return undefined;
        }

        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const { data } = await axios.get('/search-listings', { params: { query: trimmed } });
                setResults(Array.isArray(data?.listings) ? data.listings : []);
            } catch {
                setResults([]);
            } finally {
                setLoading(false);
            }
        }, 250);

        return () => clearTimeout(timer);
    }, [query]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Search Input Row */}
                <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-gray-400 shrink-0">
                        <path d="M9.58317 17.4998C13.9554 17.4998 17.4998 13.9554 17.4998 9.58317C17.4998 5.21092 13.9554 1.6665 9.58317 1.6665C5.21092 1.6665 1.6665 5.21092 1.6665 9.58317C1.6665 13.9554 5.21092 17.4998 9.58317 17.4998Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M18.3332 18.3332L16.6665 16.6665" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && query.trim().length > 0) {
                                e.preventDefault();
                                onClose?.();
                                router.get('/search-marketplace', { search: query.trim() });
                            }
                        }}
                        placeholder="Search any listing..."
                        className="flex-1 text-sm sm:text-base text-gray-900 placeholder:text-gray-400 focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-8 w-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600"
                        aria-label="Close search"
                    >
                        <i className="fa-solid fa-xmark text-xs" />
                    </button>
                </div>

                {/* Results */}
                <div className="max-h-96 overflow-y-auto no-scrollbar">
                    {loading ? (
                        <div className="p-8 text-center text-sm text-gray-400">Searching...</div>
                    ) : query.trim().length >= 2 && results.length === 0 ? (
                        <div className="p-8 text-center text-sm text-gray-400">No results found</div>
                    ) : results.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                            {results.map((item) => {
                                const thumb = Array.isArray(item.images) && item.images[0] ? item.images[0] : null;
                                const priceVal = item.list_type === 'auction' ? item.minimum_bid : item.price;
                                return (
                                    <Link
                                        key={item.id}
                                        href={route('product.show', item.slug)}
                                        onClick={onClose}
                                        className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <img
                                                src={thumb || '/assets/images/newwban1.webp'}
                                                alt={item.title}
                                                className="h-11 w-14 rounded-lg object-cover border border-gray-200 shrink-0"
                                            />
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-gray-900 truncate">{item.title}</div>
                                                <div className="text-xs text-gray-400 uppercase">
                                                    {item.list_type} {item.category?.name ? `· ${item.category.name}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-xs sm:text-sm font-extrabold text-gray-900 shrink-0">
                                            {Number(priceVal || 0).toLocaleString()} PKR
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-6 text-center text-xs text-gray-400">
                            Type at least 2 characters to search listings.
                        </div>
                    )}
                </div>

                {query.trim().length >= 2 && (
                    <div className="border-t border-gray-100 bg-gray-50 px-4 py-2.5 flex justify-end">
                        <Link
                            href={`/search-marketplace?search=${encodeURIComponent(query.trim())}`}
                            onClick={onClose}
                            className="text-xs font-bold text-[#43ACE9] hover:underline"
                        >
                            View all results in Marketplace &rarr;
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}

