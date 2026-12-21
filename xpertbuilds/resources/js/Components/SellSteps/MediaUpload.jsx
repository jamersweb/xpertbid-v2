import React from 'react';
import SortableImageGrid from '@/Components/SortableImageGrid';

export default function MediaUpload({
    imageItems = [],
    onChangeImageItems,
    existingVideos = [],
    newVideos = [],
    onAddImages,
    onAddVideos,
    onRemoveExistingVideo,
    onRemoveNewVideo,
    onBack,
    onSubmit,
    submitting,
    errors = {},
}) {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Photos &amp; Videos</h2>
                <p className="text-sm text-gray-500 mt-1">
                    Upload at least 1 image or video. Images: JPG, PNG, WEBP up to 10MB; Videos: MP4, WEBM, MOV up to 15MB.
                </p>
                {errors.media && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
                        {errors.media}
                    </div>
                )}
            </div>

            {/* Images Upload */}
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-800">Images</span>
                    <label className="cursor-pointer rounded-xl bg-gray-900 hover:bg-black px-4 py-2 text-xs font-semibold text-white">
                        <i className="fa-solid fa-cloud-arrow-up mr-1.5"></i>
                        Add Photos
                        <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => {
                                if (e.target.files?.length) {
                                    const files = Array.from(e.target.files);
                                    const valid = files.filter((f) => f.size <= 10 * 1024 * 1024);
                                    if (valid.length < files.length) {
                                        window.alert('Some images exceeded the 10 MB limit and were skipped.');
                                    }
                                    if (valid.length) onAddImages(valid);
                                    e.target.value = '';
                                }
                            }}
                        />
                    </label>
                </div>

                {errors['new_images.0'] && <p className="text-xs text-red-600">{errors['new_images.0']}</p>}

                <SortableImageGrid items={imageItems} onChange={onChangeImageItems} />
            </div>

            {/* Videos Upload */}
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-800">Videos (optional)</span>
                    <label className="cursor-pointer rounded-xl border border-gray-300 bg-white hover:bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-800">
                        <i className="fa-solid fa-video mr-1.5"></i>
                        Add Videos
                        <input
                            type="file"
                            multiple
                            accept="video/mp4,video/webm,video/quicktime"
                            className="hidden"
                            onChange={(e) => {
                                if (e.target.files?.length) {
                                    const files = Array.from(e.target.files);
                                    const valid = files.filter((f) => f.size <= 15 * 1024 * 1024);
                                    if (valid.length < files.length) {
                                        window.alert('Some videos exceeded the 15 MB limit and were skipped.');
                                    }
                                    if (valid.length) onAddVideos(valid);
                                    e.target.value = '';
                                }
                            }}
                        />
                    </label>
                </div>

                {(existingVideos.length > 0 || newVideos.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {existingVideos.map((src, idx) => (
                            <div key={`exv-${idx}`} className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                                <video src={src} controls preload="metadata" className="w-full h-40 object-cover bg-black" />
                                <div className="flex items-center justify-between px-3 py-2 text-xs">
                                    <span className="truncate text-gray-700">{src.split('/').pop()}</span>
                                    <button type="button" onClick={() => onRemoveExistingVideo(idx)} className="text-red-600 font-semibold ml-3 shrink-0">
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ))}
                        {newVideos.map((file, idx) => (
                            <div key={`newv-${idx}`} className="rounded-xl overflow-hidden border border-blue-200 bg-blue-50/40">
                                <video src={URL.createObjectURL(file)} controls preload="metadata" className="w-full h-40 object-cover bg-black" />
                                <div className="flex items-center justify-between px-3 py-2 text-xs">
                                    <span className="truncate text-blue-800">
                                        {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                                    </span>
                                    <button type="button" onClick={() => onRemoveNewVideo(idx)} className="text-red-600 font-semibold ml-3 shrink-0">
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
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
                    disabled={submitting}
                    onClick={onSubmit}
                    className="rounded-xl bg-black px-7 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                >
                    {submitting ? 'Submitting...' : 'Submit Listing'}
                </button>
            </div>
        </div>
    );
}

