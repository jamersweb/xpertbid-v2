import React from 'react';

const OPTIONS = [
    {
        id: 'normal',
        title: 'Normal Listing',
        subtitle: 'Fixed price, variations, discount, stock & WhatsApp or Checkout buy option.',
        icon: 'fa-tag',
        badge: 'Properties · Services · Materials',
    },
    {
        id: 'auction',
        title: 'Auction Listing',
        subtitle: 'Set starting bid, market price, start & end date/time for competitive bidding.',
        icon: 'fa-gavel',
        badge: 'Timed Bidding',
    },
];

export default function ListTypeSelection({ value, onSelect }) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Choose Listing Type</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Select how you want buyers to interact with your listing.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {OPTIONS.map((opt) => {
                    const selected = value === opt.id;
                    return (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => onSelect(opt.id)}
                            className={`text-left rounded-2xl border-2 p-6 transition-all flex flex-col justify-between gap-4 ${
                                selected
                                    ? 'border-black bg-gray-900 text-white shadow-lg'
                                    : 'border-gray-200 bg-white hover:border-gray-400 text-gray-900'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <span
                                    className={`h-12 w-12 rounded-2xl flex items-center justify-center text-lg ${
                                        selected ? 'bg-white text-black' : 'bg-gray-100 text-gray-800'
                                    }`}
                                >
                                    <i className={`fa-solid ${opt.icon}`}></i>
                                </span>
                                <span
                                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                                        selected ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-600'
                                    }`}
                                >
                                    {opt.badge}
                                </span>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold">{opt.title}</h3>
                                <p className={`text-sm mt-1 leading-relaxed ${selected ? 'text-gray-300' : 'text-gray-500'}`}>
                                    {opt.subtitle}
                                </p>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

