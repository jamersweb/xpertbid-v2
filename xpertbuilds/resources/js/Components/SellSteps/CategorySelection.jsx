import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function CategorySelection({
    categories = [],
    categoryId,
    subCategoryId,
    childCategoryId,
    error,
    onChange,
    onBack,
    onNext,
}) {
    const [subCategories, setSubCategories] = useState([]);
    const [childCategories, setChildCategories] = useState([]);
    const [loadingSub, setLoadingSub] = useState(false);
    const [loadingChild, setLoadingChild] = useState(false);

    useEffect(() => {
        if (!categoryId) {
            setSubCategories([]);
            return;
        }
        setLoadingSub(true);
        axios
            .get(`/get-subcategories/${categoryId}`)
            .then((res) => setSubCategories(res.data?.subcategories || []))
            .finally(() => setLoadingSub(false));
    }, [categoryId]);

    useEffect(() => {
        if (!subCategoryId) {
            setChildCategories([]);
            return;
        }
        setLoadingChild(true);
        axios
            .get(`/get-children/${subCategoryId}`)
            .then((res) => setChildCategories(res.data?.subcategories || []))
            .finally(() => setLoadingChild(false));
    }, [subCategoryId]);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Select Category</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Choose the vertical, subcategory, and child category for your listing.
                </p>
                {error && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
                        {error}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Level 1 */}
                <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
                        1. Main Category *
                    </div>
                    <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => onChange({ category_id: String(cat.id), sub_category_id: '', child_category_id: '' })}
                                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between transition-colors ${
                                    String(categoryId) === String(cat.id)
                                        ? 'bg-black text-white'
                                        : 'text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                <span>{cat.name}</span>
                                <i className="fa-solid fa-chevron-right text-[10px] opacity-60"></i>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Level 2 */}
                <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
                        2. Subcategory
                    </div>
                    <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                        {!categoryId ? (
                            <p className="p-4 text-xs text-gray-400">Select a main category first.</p>
                        ) : loadingSub ? (
                            <p className="p-4 text-xs text-gray-400">Loading...</p>
                        ) : subCategories.length === 0 ? (
                            <p className="p-4 text-xs text-gray-400">No subcategories.</p>
                        ) : (
                            subCategories.map((sub) => (
                                <button
                                    key={sub.id}
                                    type="button"
                                    onClick={() => onChange({ category_id: String(categoryId), sub_category_id: String(sub.id), child_category_id: '' })}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium flex items-center justify-between transition-colors ${
                                        String(subCategoryId) === String(sub.id)
                                            ? 'bg-black text-white'
                                            : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                                >
                                    <span className="truncate">{sub.name}</span>
                                    <i className="fa-solid fa-chevron-right text-[10px] opacity-60"></i>
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Level 3 */}
                <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
                        3. Child Category
                    </div>
                    <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                        {!subCategoryId ? (
                            <p className="p-4 text-xs text-gray-400">Select a subcategory first.</p>
                        ) : loadingChild ? (
                            <p className="p-4 text-xs text-gray-400">Loading...</p>
                        ) : childCategories.length === 0 ? (
                            <p className="p-4 text-xs text-gray-400">No child categories.</p>
                        ) : (
                            childCategories.map((ch) => (
                                <button
                                    key={ch.id}
                                    type="button"
                                    onClick={() => onChange({ category_id: String(categoryId), sub_category_id: String(subCategoryId), child_category_id: String(ch.id) })}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                                        String(childCategoryId) === String(ch.id)
                                            ? 'bg-black text-white'
                                            : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                                >
                                    {ch.name}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </div>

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
                    Continue &rarr;
                </button>
            </div>
        </div>
    );
}

