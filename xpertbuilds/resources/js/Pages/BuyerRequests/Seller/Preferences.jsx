import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import GoogleLocationPicker from '@/Components/GoogleLocationPicker';

export default function Preferences({ categories = [], preference = null }) {
    const [selectedCategoryIds, setSelectedCategoryIds] = useState(() =>
        (preference?.categories || []).map((c) => Number(c.id))
    );
    const [locations, setLocations] = useState(() => preference?.locations || []);
    const [pickerVal, setPickerVal] = useState({});
    const [saving, setSaving] = useState(false);

    const toggleCategory = (id) => {
        const num = Number(id);
        setSelectedCategoryIds((prev) =>
            prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num]
        );
    };

    const handleAddLocation = (loc) => {
        if (!loc?.address) return;
        const exists = locations.some(
            (l) => l.location_label.toLowerCase() === loc.address.toLowerCase()
        );
        if (!exists) {
            setLocations((prev) => [
                ...prev,
                {
                    location_label: loc.address,
                    country: loc.country || null,
                    state: loc.state || null,
                    city: loc.city || null,
                    latitude: loc.latitude || null,
                    longitude: loc.longitude || null,
                },
            ]);
        }
        setPickerVal({});
    };

    const handleSave = (e) => {
        e.preventDefault();
        setSaving(true);
        router.put(
            route('seller.buyer-request-preferences.update'),
            {
                category_ids: selectedCategoryIds,
                locations,
            },
            {
                onFinish: () => setSaving(false),
            }
        );
    };

    return (
        <AppLayout title="Buyer Request Alert Preferences">
            <Head title="Alert Preferences | XpertBuilds" />

            <div className="bg-[#F7F8F9] min-h-screen py-8">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-extrabold text-[#23262F]">Lead Alert Preferences</h1>
                            <p className="text-sm text-slate-500 mt-0.5">
                                Get email notifications when buyers post matching requests in your categories &amp; cities.
                            </p>
                        </div>
                        <Link
                            href={route('seller.buyer-requests.browse')}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#23262F] hover:bg-slate-50"
                        >
                            Back to Leads
                        </Link>
                    </div>

                    <form onSubmit={handleSave} className="space-y-6">
                        <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 sm:p-6 shadow-xs space-y-4">
                            <h2 className="text-base font-bold text-[#23262F]">Preferred Categories</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                                {categories.map((cat) => {
                                    const active = selectedCategoryIds.includes(Number(cat.id));
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => toggleCategory(cat.id)}
                                            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                                                active
                                                    ? 'border-[#43ACE9] bg-[#EEF7FD] text-[#23262F]'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                            }`}
                                        >
                                            <span className="truncate">{cat.name}</span>
                                            {active && <i className="fa-solid fa-check text-xs text-[#43ACE9]" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="rounded-2xl bg-white border border-[#ECEFF2] p-5 sm:p-6 shadow-xs space-y-4">
                            <div>
                                <h2 className="text-base font-bold text-[#23262F]">Preferred Locations</h2>
                                <p className="text-xs text-slate-500">
                                    Leave empty to receive alerts for all locations in your selected categories.
                                </p>
                            </div>

                            <GoogleLocationPicker value={pickerVal} onChange={handleAddLocation} />

                            {locations.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {locations.map((loc, idx) => (
                                        <span
                                            key={`${loc.location_label}-${idx}`}
                                            className="inline-flex items-center gap-2 rounded-full bg-slate-100 border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#23262F]"
                                        >
                                            <i className="fa-solid fa-location-dot text-[#43ACE9]" />
                                            <span>{loc.location_label}</span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setLocations((prev) => prev.filter((_, i) => i !== idx))
                                                }
                                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                                aria-label="Remove location"
                                            >
                                                <i className="fa-solid fa-xmark" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-xl bg-[#23262F] hover:bg-black text-white px-7 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer"
                            >
                                {saving ? 'Saving...' : 'Save Preferences'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}

