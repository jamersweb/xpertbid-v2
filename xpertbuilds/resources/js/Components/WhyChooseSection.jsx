import React from 'react';

const REASONS = [
    {
        icon: 'fa-shield-halved',
        title: 'Verified Properties & Builders',
        desc: 'Every featured listing, architect, and turnkey contractor is vetted for quality and compliance.',
    },
    {
        icon: 'fa-key',
        title: 'Single XpertBid Account',
        desc: 'Use one XpertBid login seamlessly across XpertBid Main and XpertBuilds without creating separate passwords.',
    },
    {
        icon: 'fa-file-invoice-dollar',
        title: 'Transparent Estimates',
        desc: 'Compare per-sq.ft construction packages, renovation quotes, and plot prices upfront.',
    },
    {
        icon: 'fa-headset',
        title: 'Dedicated Project Support',
        desc: 'Connect directly with support or verified sellers on WhatsApp for fast site visits and quotes.',
    },
];

export default function WhyChooseSection() {
    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="rounded-3xl bg-white border border-gray-200 p-6 sm:p-10 shadow-xs">
                <div className="text-center max-w-2xl mx-auto mb-8">
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Why Choose XpertBuilds?</h2>
                    <p className="text-sm text-gray-500 mt-2">
                        A single ecosystem connecting property buyers, home renovators, and construction experts.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {REASONS.map((r) => (
                        <div key={r.title} className="rounded-2xl bg-slate-50 border border-slate-100 p-5">
                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white mb-3">
                                <i className={`fa-solid ${r.icon}`}></i>
                            </span>
                            <h3 className="font-bold text-sm text-gray-900 mb-1.5">{r.title}</h3>
                            <p className="text-xs text-gray-600 leading-relaxed">{r.desc}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

