import React from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import GoogleLocationPicker from '@/Components/GoogleLocationPicker';

export default function DetailsForm({
    form,
    setField,
    currency,
    dynamicFields = [],
    onBack,
    onNext,
    errors = {},
}) {
    const isAuction = form.list_type === 'auction';

    const addVariation = () => {
        setField('variations', [
            ...(form.variations || []),
            { name: '', price: '', discount_type: '', discount_value: '' },
        ]);
    };

    const updateVariation = (idx, key, val) => {
        const next = [...(form.variations || [])];
        next[idx] = { ...next[idx], [key]: val };
        setField('variations', next);
    };

    const removeVariation = (idx) => {
        setField(
            'variations',
            (form.variations || []).filter((_, i) => i !== idx)
        );
    };

    const setDynamicValue = (key, val) => {
        setField('category_features', {
            ...(form.category_features || {}),
            [key]: val,
        });
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Listing Details</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Enter title, description, location, pricing, and category specifications.
                </p>
                {Object.keys(errors).length > 0 && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                        <div className="font-bold mb-1">Please fix the required fields below before continuing:</div>
                        <ul className="list-disc list-inside space-y-0.5">
                            {Object.values(errors).map((msg, i) => (
                                <li key={i}>{msg}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            {/* Title & Description */}
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5 space-y-4">
                <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-1">Title *</label>
                    <input
                        type="text"
                        required
                        value={form.title}
                        onChange={(e) => setField('title', e.target.value)}
                        placeholder="e.g. 1 Kanal Modern House in DHA Phase 6"
                        className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                    />
                    {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-1">Description</label>
                    <div className="sell-quill rounded-xl border border-gray-300 overflow-hidden bg-white">
                        <ReactQuill
                            theme="snow"
                            value={form.description || ''}
                            onChange={(val) => setField('description', val)}
                            placeholder="Describe key features, dimensions, materials, or terms..."
                        />
                    </div>
                    {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
                </div>
            </div>

            {/* Single Address Field (GoogleLocationPicker) */}
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5">
                <GoogleLocationPicker
                    value={{
                        address: form.address,
                        country: form.country,
                        state: form.state,
                        city: form.city,
                        area: form.area,
                        latitude: form.latitude,
                        longitude: form.longitude,
                        map_url: form.map_url,
                    }}
                    onChange={(loc) => {
                        setField('address', loc.address || '');
                        setField('country', loc.country || '');
                        setField('state', loc.state || '');
                        setField('city', loc.city || '');
                        setField('area', loc.area || '');
                        setField('latitude', loc.latitude ?? '');
                        setField('longitude', loc.longitude ?? '');
                        setField('map_url', loc.map_url || '');
                    }}
                    error={errors.address}
                />
            </div>

            {/* Pricing & Mode */}
            {isAuction ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                        Auction Pricing &amp; Schedule
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-1">
                                Minimum Bid ({currency}) *
                            </label>
                            <input
                                type="number"
                                min="1"
                                step="any"
                                required
                                value={form.minimum_bid}
                                onChange={(e) => setField('minimum_bid', e.target.value)}
                                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.minimum_bid && <p className="text-xs text-red-600 mt-1">{errors.minimum_bid}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-1">
                                Market Price ({currency})
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={form.market_price}
                                onChange={(e) => setField('market_price', e.target.value)}
                                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.market_price && <p className="text-xs text-red-600 mt-1">{errors.market_price}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {(() => {
                            const now = new Date();
                            const pad = (n) => String(n).padStart(2, '0');
                            const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00`;
                            const todayMin = fmt(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
                            const tomorrowMin = fmt(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
                            const endMin = form.start_at && form.start_at > tomorrowMin ? form.start_at : tomorrowMin;
                            return (
                                <>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-800 mb-1">Start Date &amp; Time *</label>
                                        <input
                                            type="datetime-local"
                                            required
                                            min={todayMin}
                                            value={form.start_at}
                                            onChange={(e) => setField('start_at', e.target.value)}
                                            className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                        />
                                        {errors.start_at && <p className="text-xs text-red-600 mt-1">{errors.start_at}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-800 mb-1">End Date &amp; Time *</label>
                                        <input
                                            type="datetime-local"
                                            required
                                            min={endMin}
                                            value={form.end_at}
                                            onChange={(e) => setField('end_at', e.target.value)}
                                            className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                        />
                                        {errors.end_at && <p className="text-xs text-red-600 mt-1">{errors.end_at}</p>}
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>
            ) : (
                <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5 space-y-5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                        Pricing, Stock &amp; Buyer Action
                    </h3>

                    {/* Purchase Mode: WhatsApp vs Checkout (Normal Only) */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-800 mb-2">
                            How should buyers purchase or inquire? *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setField('purchase_mode', 'whatsapp')}
                                className={`text-left rounded-xl border-2 p-3.5 transition-all flex items-start gap-3 ${
                                    form.purchase_mode === 'whatsapp'
                                        ? 'border-emerald-600 bg-emerald-50/70'
                                        : 'border-gray-200 hover:border-gray-300'
                                }`}
                            >
                                <i className="fa-brands fa-whatsapp text-emerald-600 text-xl mt-0.5"></i>
                                <div>
                                    <div className="text-sm font-bold text-gray-900">Contact XpertBuilds Support</div>
                                    <div className="text-xs text-gray-500">Buyer contacts XpertBuilds support via WhatsApp.</div>
                                </div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setField('purchase_mode', 'checkout')}
                                className={`text-left rounded-xl border-2 p-3.5 transition-all flex items-start gap-3 ${
                                    form.purchase_mode === 'checkout'
                                        ? 'border-black bg-gray-50'
                                        : 'border-gray-200 hover:border-gray-300'
                                }`}
                            >
                                <i className="fa-solid fa-cart-shopping text-gray-800 text-lg mt-0.5"></i>
                                <div>
                                    <div className="text-sm font-bold text-gray-900">Direct Buy (Checkout)</div>
                                    <div className="text-xs text-gray-500">Buyer can purchase directly through checkout.</div>
                                </div>
                            </button>
                        </div>
                        {errors.purchase_mode && <p className="text-xs text-red-600 mt-1">{errors.purchase_mode}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-1">Price ({currency})</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={form.price}
                                onChange={(e) => setField('price', e.target.value)}
                                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.price && <p className="text-xs text-red-600 mt-1">{errors.price}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-1">Discount Type</label>
                            <select
                                value={form.discount_type}
                                onChange={(e) => setField('discount_type', e.target.value)}
                                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-black focus:outline-none"
                            >
                                <option value="">No Discount</option>
                                <option value="percent">Percent (%)</option>
                                <option value="flat">Flat ({currency})</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-1">Discount Value</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                disabled={!form.discount_type}
                                value={form.discount_value}
                                onChange={(e) => setField('discount_value', e.target.value)}
                                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none disabled:bg-gray-50"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-1">Stock</label>
                            <input
                                type="number"
                                min="0"
                                value={form.stock}
                                onChange={(e) => setField('stock', e.target.value)}
                                placeholder="Optional"
                                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                            />
                            {errors.stock && <p className="text-xs text-red-600 mt-1">{errors.stock}</p>}
                        </div>
                    </div>

                    {/* Variations */}
                    <div className="pt-2 border-t border-gray-100 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-gray-800">Variations (optional)</span>
                            <button
                                type="button"
                                onClick={addVariation}
                                className="rounded-lg bg-gray-100 hover:bg-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-800"
                            >
                                + Add Variation
                            </button>
                        </div>

                        {(form.variations || []).map((v, idx) => (
                            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-gray-50 p-3 rounded-xl">
                                <input
                                    type="text"
                                    placeholder="Variation name (e.g. 5 Marla)"
                                    value={v.name || ''}
                                    onChange={(e) => updateVariation(idx, 'name', e.target.value)}
                                    className="sm:col-span-4 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs"
                                />
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    placeholder={`Price (${currency})`}
                                    value={v.price || ''}
                                    onChange={(e) => updateVariation(idx, 'price', e.target.value)}
                                    className="sm:col-span-3 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs"
                                />
                                <select
                                    value={v.discount_type || ''}
                                    onChange={(e) => updateVariation(idx, 'discount_type', e.target.value)}
                                    className="sm:col-span-2 rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs"
                                >
                                    <option value="">No Disc.</option>
                                    <option value="percent">%</option>
                                    <option value="flat">Flat</option>
                                </select>
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    placeholder="Disc."
                                    disabled={!v.discount_type}
                                    value={v.discount_value || ''}
                                    onChange={(e) => updateVariation(idx, 'discount_value', e.target.value)}
                                    className="sm:col-span-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs disabled:bg-gray-100"
                                />
                                <button
                                    type="button"
                                    onClick={() => removeVariation(idx)}
                                    className="sm:col-span-1 text-red-600 hover:text-red-800 text-xs font-bold py-1"
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Dynamic Fields */}
            {dynamicFields.length > 0 && (
                <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                        Additional Specifications
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {dynamicFields.map((df) => {
                            const key = df.field_name;
                            const val = form.category_features?.[key] ?? '';
                            const opts = Array.isArray(df.options) ? df.options : [];

                            if (df.input_type === 'textarea') {
                                return (
                                    <div key={df.id} className="sm:col-span-2">
                                        <label className="block text-sm font-semibold text-gray-800 mb-1">
                                            {df.label} {df.is_required && '*'}
                                        </label>
                                        <textarea
                                            rows={3}
                                            required={df.is_required}
                                            value={val}
                                            onChange={(e) => setDynamicValue(key, e.target.value)}
                                            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-black focus:outline-none"
                                        />
                                    </div>
                                );
                            }

                            if (df.input_type === 'select') {
                                return (
                                    <div key={df.id}>
                                        <label className="block text-sm font-semibold text-gray-800 mb-1">
                                            {df.label} {df.is_required && '*'}
                                        </label>
                                        <select
                                            required={df.is_required}
                                            value={val}
                                            onChange={(e) => setDynamicValue(key, e.target.value)}
                                            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                        >
                                            <option value="">Select {df.label}</option>
                                            {opts.map((opt) => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </div>
                                );
                            }

                            if (df.input_type === 'radio') {
                                return (
                                    <div key={df.id}>
                                        <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                                            {df.label} {df.is_required && '*'}
                                        </label>
                                        <div className="flex flex-wrap gap-3">
                                            {opts.map((opt) => (
                                                <label key={opt} className="inline-flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name={`df_${df.id}`}
                                                        required={df.is_required}
                                                        checked={val === opt}
                                                        onChange={() => setDynamicValue(key, opt)}
                                                    />
                                                    <span>{opt}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                );
                            }

                            if (df.input_type === 'checkbox') {
                                return (
                                    <div key={df.id} className="flex items-center pt-5">
                                        <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(val)}
                                                onChange={(e) => setDynamicValue(key, e.target.checked)}
                                                className="rounded border-gray-300 text-black focus:ring-black"
                                            />
                                            <span>{df.label}</span>
                                        </label>
                                    </div>
                                );
                            }

                            return (
                                <div key={df.id}>
                                    <label className="block text-sm font-semibold text-gray-800 mb-1">
                                        {df.label} {df.is_required && '*'}
                                    </label>
                                    <input
                                        type={df.input_type || 'text'}
                                        required={df.is_required}
                                        value={val}
                                        onChange={(e) => setDynamicValue(key, e.target.value)}
                                        className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-black focus:outline-none"
                                    />
                                    {errors[`category_features.${key}`] && (
                                        <p className="text-xs text-red-600 mt-1">{errors[`category_features.${key}`]}</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                    &larr; Back
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    className="rounded-xl bg-black px-6 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
                >
                    Continue to Media &rarr;
                </button>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .sell-quill .ql-toolbar.ql-snow { border: none; border-bottom: 1px solid #e5e7eb; background: #f9fafb; }
                .sell-quill .ql-container.ql-snow { border: none; min-height: 140px; font-family: inherit; font-size: 14px; }
                .sell-quill .ql-editor { min-height: 140px; }
            ` }} />
        </div>
    );
}

