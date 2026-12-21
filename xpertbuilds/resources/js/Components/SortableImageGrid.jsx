import React, { useState } from 'react';

export function buildInitialImageItems(existingImages = []) {
    if (!Array.isArray(existingImages)) return [];
    return existingImages.map((src, idx) => ({
        id: `ex-${idx}-${src}`,
        type: 'existing',
        src,
    }));
}

export function createNewImageItems(files = []) {
    return files.map((file, idx) => ({
        id: `new-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'new',
        file,
        src: URL.createObjectURL(file),
    }));
}

export function appendOrderedImagesToFormData(fd, imageItems = []) {
    const existing = [];
    const order = [];
    let newIndex = 0;

    imageItems.forEach((item) => {
        if (item.type === 'existing') {
            existing.push(item.src);
            order.push({ type: 'existing', path: item.src });
        } else if (item.type === 'new' && item.file) {
            fd.append('new_images[]', item.file);
            order.push({ type: 'new', index: newIndex++ });
        }
    });

    fd.append('existing_images', JSON.stringify(existing));
    fd.append('image_order', JSON.stringify(order));
}

const resolveImageUrl = (src) => {
    if (!src) return '';
    if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/') || src.startsWith('blob:')) {
        return src;
    }
    return `/storage/${src}`;
};

export default function SortableImageGrid({ items = [], onChange }) {
    const [dragIdx, setDragIdx] = useState(null);
    const [overIdx, setOverIdx] = useState(null);

    const moveItem = (from, to) => {
        if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
        const next = [...items];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        onChange(next);
    };

    const removeItem = (idx) => {
        onChange(items.filter((_, i) => i !== idx));
    };

    if (!items.length) {
        return (
            <div className="rounded-xl border border-dashed border-gray-300 py-8 text-center text-xs text-gray-400">
                No photos selected yet. Drag &amp; drop or use arrows to reorder after uploading.
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <p className="text-[11px] text-gray-500">
                Drag photos or use the arrow buttons to change display order. Position #1 is the Cover photo.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {items.map((item, idx) => (
                    <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDragIdx(idx)}
                        onDragOver={(e) => {
                            e.preventDefault();
                            if (overIdx !== idx) setOverIdx(idx);
                        }}
                        onDragLeave={() => {
                            if (overIdx === idx) setOverIdx(null);
                        }}
                        onDrop={(e) => {
                            e.preventDefault();
                            if (dragIdx !== null && dragIdx !== idx) {
                                moveItem(dragIdx, idx);
                            }
                            setDragIdx(null);
                            setOverIdx(null);
                        }}
                        onDragEnd={() => {
                            setDragIdx(null);
                            setOverIdx(null);
                        }}
                        className={`relative group rounded-xl overflow-hidden border aspect-square bg-gray-50 cursor-move transition-all ${
                            overIdx === idx
                                ? 'border-black ring-2 ring-black/30 scale-[1.02]'
                                : item.type === 'new'
                                ? 'border-blue-300'
                                : 'border-gray-200'
                        }`}
                    >
                        <img
                            src={resolveImageUrl(item.src)}
                            alt={`Image ${idx + 1}`}
                            className="w-full h-full object-cover pointer-events-none"
                        />

                        {/* Top Left Badge */}
                        <span
                            className={`absolute top-1.5 left-1.5 text-white text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                idx === 0 ? 'bg-black/85' : 'bg-gray-900/65'
                            }`}
                        >
                            {idx === 0 ? '#1 Cover' : `#${idx + 1}`}
                        </span>

                        {/* Top Right Remove */}
                        <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md bg-red-600 text-white text-xs flex items-center justify-center shadow hover:bg-red-700"
                            title="Remove"
                        >
                            <i className="fa-solid fa-xmark" />
                        </button>

                        {/* Bottom Reorder Bar */}
                        <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 bg-black/70 backdrop-blur-xs rounded-lg px-1.5 py-1">
                            <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveItem(idx, idx - 1)}
                                className="h-6 w-6 flex items-center justify-center text-[11px] text-white rounded hover:bg-white/20 disabled:opacity-30"
                                title="Move Left"
                            >
                                <i className="fa-solid fa-chevron-left" />
                            </button>
                            {idx > 0 ? (
                                <button
                                    type="button"
                                    onClick={() => moveItem(idx, 0)}
                                    className="px-2 py-0.5 text-[10px] font-semibold text-white rounded hover:bg-white/20"
                                    title="Set as Cover (#1)"
                                >
                                    Set Cover
                                </button>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                                    <i className="fa-solid fa-star text-[9px]" />
                                    Cover
                                </span>
                            )}
                            <button
                                type="button"
                                disabled={idx === items.length - 1}
                                onClick={() => moveItem(idx, idx + 1)}
                                className="h-6 w-6 flex items-center justify-center text-[11px] text-white rounded hover:bg-white/20 disabled:opacity-30"
                                title="Move Right"
                            >
                                <i className="fa-solid fa-chevron-right" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

