import React from 'react';

export default function HeroSection() {
    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6">
            <div className="overflow-hidden rounded-3xl shadow-sm border border-gray-100 bg-white">
                <picture>
                    <source media="(max-width: 767px)" srcSet="/assets/images/XpertBuildBanner1.png" />
                    <img
                        src="/assets/images/herobanner.png"
                        alt="XpertBuilds Banner"
                        className="w-full h-auto block object-cover"
                    />
                </picture>
            </div>
        </section>
    );
}
