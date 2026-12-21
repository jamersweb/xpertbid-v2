import React from 'react';
import { Link } from '@inertiajs/react';

export default function AdminPagination({ paginator }) {
    if (!paginator || !Array.isArray(paginator.links) || paginator.links.length <= 3) {
        return null;
    }

    return (
        <div className="px-6 py-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-gray-500">
                Showing {paginator.from || 0}–{paginator.to || 0} of {paginator.total || 0}
            </span>
            <div className="flex flex-wrap gap-1">
                {paginator.links.map((link, idx) => (
                    <Link
                        key={idx}
                        href={link.url || '#'}
                        preserveState
                        preserveScroll
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            link.active
                                ? 'bg-black text-white'
                                : link.url
                                ? 'text-gray-600 hover:bg-gray-100'
                                : 'text-gray-300 pointer-events-none'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ))}
            </div>
        </div>
    );
}

