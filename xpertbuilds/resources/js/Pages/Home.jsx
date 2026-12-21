import React, { useMemo, useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import HeroSection from '@/Components/HeroSection';
import BrowseCategoriesSlider from '@/Components/BrowseCategoriesSlider';
import HomeListingSection from '@/Components/HomeListingSection';
import WhyChooseSection from '@/Components/WhyChooseSection';

export default function Home({ featuredListings = [], categorySections = [] }) {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredFeatured = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return featuredListings;
        return featuredListings.filter((item) =>
            `${item.title || ''} ${item.city || ''} ${item.category?.name || ''}`.toLowerCase().includes(q)
        );
    }, [featuredListings, searchTerm]);

    const filteredSections = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return categorySections;
        return categorySections.map((sec) => ({
            ...sec,
            items: (sec.items || []).filter((item) =>
                `${item.title || ''} ${item.city || ''} ${sec.title || ''}`.toLowerCase().includes(q)
            ),
        })).filter((sec) => sec.items.length > 0);
    }, [categorySections, searchTerm]);

    return (
        <AppLayout
            title="Properties, Home Renovation & Construction Marketplace"
            onSearch={(q) => setSearchTerm(q)}
        >
            <div className="home-page overflow-x-hidden">
                <HeroSection />

                {searchTerm && (
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-2 flex items-center justify-between">
                        <p className="text-sm text-gray-600">
                            Showing results for <strong>&ldquo;{searchTerm}&rdquo;</strong>
                        </p>
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                            Clear search
                        </button>
                    </div>
                )}

                <BrowseCategoriesSlider />

                <HomeListingSection
                    id="section-featured"
                    title="Featured Listings"
                    subtitle="Top verified properties, renovation packages, and turnkey builders"
                    items={filteredFeatured}
                    viewAllUrl={route('marketplace.index')}
                />

                {filteredSections.map((section) => (
                    <HomeListingSection
                        key={section.slug}
                        id={`section-${section.slug}`}
                        title={section.title}
                        subtitle={section.subtitle}
                        items={section.items}
                        viewAllUrl={section.viewAllUrl}
                    />
                ))}

                <WhyChooseSection />
            </div>
        </AppLayout>
    );
}
