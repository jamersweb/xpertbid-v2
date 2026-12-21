import React, { useEffect } from 'react';

export default function ConfirmModal({
    open,
    title = 'Are you sure?',
    message = 'This action cannot be undone.',
    confirmText = 'Yes, Delete',
    cancelText = 'Cancel',
    variant = 'danger',
    processing = false,
    onConfirm,
    onCancel,
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !processing) onCancel?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, processing, onCancel]);

    if (!open) return null;

    const isWarning = variant === 'warning';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={() => !processing && onCancel?.()}
        >
            <div
                className="w-full max-w-md rounded-2xl bg-white border border-gray-100 shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-4">
                    <div
                        className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${
                            isWarning ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                        }`}
                    >
                        <i className={`fa-solid ${isWarning ? 'fa-triangle-exclamation' : 'fa-trash'} text-base`} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold text-gray-900">{title}</h3>
                        <p className="text-sm text-gray-500 mt-1">{message}</p>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onCancel}
                        className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onConfirm}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                            isWarning
                                ? 'bg-amber-600 hover:bg-amber-700'
                                : 'bg-red-600 hover:bg-red-700'
                        }`}
                    >
                        {processing ? 'Processing...' : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

