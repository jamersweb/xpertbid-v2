import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { usePage } from '@inertiajs/react';

export default function FavoriteToggleButton({ listingId, variant = 'circle', className = '' }) {
    const { auth, favoriteListingIds = [] } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);
    const idNum = Number(listingId);

    const [isFavorited, setIsFavorited] = useState(() =>
        Array.isArray(favoriteListingIds) && favoriteListingIds.map(Number).includes(idNum)
    );
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        setIsFavorited(Array.isArray(favoriteListingIds) && favoriteListingIds.map(Number).includes(idNum));
    }, [favoriteListingIds, idNum]);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onSynced = (e) => {
            if (Number(e?.detail?.listingId) === idNum) {
                setIsFavorited(Boolean(e.detail.favorited));
            }
        };
        window.addEventListener('xb-favorite-toggled', onSynced);
        return () => window.removeEventListener('xb-favorite-toggled', onSynced);
    }, [idNum]);

    const handleToggle = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!isAuthenticated) {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('xb-open-auth', { detail: 'login' }));
            }
            return;
        }

        if (busy) return;
        const nextState = !isFavorited;
        setIsFavorited(nextState);
        setBusy(true);

        try {
            const { data } = await axios.post('/favorites/toggle', { listing_id: idNum });
            const confirmed = Boolean(data?.favorited ?? nextState);
            setIsFavorited(confirmed);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(
                    new CustomEvent('xb-favorite-toggled', {
                        detail: { listingId: idNum, favorited: confirmed },
                    })
                );
                window.dispatchEvent(
                    new CustomEvent('xb-toast', {
                        detail: {
                            type: 'success',
                            message: data?.message || (confirmed ? 'Added to favorites.' : 'Removed from favorites.'),
                        },
                    })
                );
            }
        } catch {
            setIsFavorited(!nextState);
            if (typeof window !== 'undefined') {
                window.dispatchEvent(
                    new CustomEvent('xb-toast', {
                        detail: { type: 'error', message: 'Could not update favorites.' },
                    })
                );
            }
        } finally {
            setBusy(false);
        }
    };

    if (variant === 'pill') {
        return (
            <button
                type="button"
                onClick={handleToggle}
                disabled={busy}
                aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isFavorited
                        ? 'bg-rose-50 text-rose-600 border border-rose-200'
                        : 'bg-[#EFEFEF] hover:bg-[#E4E4E4] text-[#1D2433]'
                } ${className}`}
            >
                <i className={`${isFavorited ? 'fa-solid text-rose-500' : 'fa-regular text-[#1D2433]'} fa-heart text-sm`} />
                <span>{isFavorited ? 'Saved' : 'Save'}</span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={handleToggle}
            disabled={busy}
            aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            className={`h-8 w-8 rounded-full bg-white/95 shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
                isFavorited ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500'
            } ${className}`}
        >
            <i className={`${isFavorited ? 'fa-solid' : 'fa-regular'} fa-heart text-sm`} />
        </button>
    );
}

