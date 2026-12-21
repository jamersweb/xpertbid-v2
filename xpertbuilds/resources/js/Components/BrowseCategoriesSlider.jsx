import React from 'react';
import { Link, usePage } from '@inertiajs/react';

const ICON_MAP = {
    'real-estate-property-auction': 'fa-building',
    'home-renovation': 'fa-paint-roller',
    'home-builder': 'fa-helmet-safety',
};

export default function BrowseCategoriesSlider() {
    const { navCategories = [] } = usePage().props;

    return (
        <section id="browse-categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Browse Categories</h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                        Explore Properties, Home Renovation &amp; Home Builder verticals
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {navCategories.map((cat) => {
                    const subs = cat.sub_categories || cat.subCategories || [];
                    const icon = ICON_MAP[cat.slug] || 'fa-layer-group';

                    return (
                        <Link
                            key={cat.id}
                            href={`/marketplace/${cat.slug}`}
                            className="group rounded-2xl bg-white border border-gray-200 p-5 shadow-xs hover:shadow-md hover:border-black transition-all flex flex-col justify-between gap-3"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="h-11 w-11 rounded-xl bg-gray-900 text-white flex items-center justify-center text-base group-hover:bg-blue-600 transition-colors">
                                        <i className={`fa-solid ${icon}`}></i>
                                    </span>
                                    <div>
                                        <h3 className="font-bold text-base text-gray-900">{cat.name}</h3>
                                        <span className="text-xs text-gray-500">
                                            {subs.length} subcategories
                                        </span>
                                    </div>
                                </div>
                                <i className="fa-solid fa-arrow-right text-xs text-gray-400 group-hover:text-black group-hover:translate-x-0.5 transition-all mt-1"></i>
                            </div>

                            {subs.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
                                    {subs.slice(0, 4).map((sub) => (
                                        <span
                                            key={sub.id}
                                            className="rounded-lg bg-gray-50 border border-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-600"
                                        >
                                            {sub.name}
                                        </span>
                                    ))}
                                    {subs.length > 4 && (
                                        <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                            +{subs.length - 4} more
                                        </span>
                                    )}
                                </div>
                            )}
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}

