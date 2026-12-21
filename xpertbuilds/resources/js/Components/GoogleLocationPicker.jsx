import React, { useEffect, useRef, useState } from 'react';

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function pickComponent(components, types) {
    const match = (components || []).find((c) =>
        (types || []).some((t) => (c.types || []).includes(t))
    );
    return match?.long_name || '';
}

export function extractFromGoogleResult(result) {
    const components = result?.address_components || [];
    const area =
        pickComponent(components, ['neighborhood', 'sublocality_level_1', 'sublocality', 'sublocality_level_2']) ||
        pickComponent(components, ['premise', 'route']);
    const city =
        pickComponent(components, ['locality', 'postal_town']) ||
        pickComponent(components, ['administrative_area_level_2']);
    const state = pickComponent(components, ['administrative_area_level_1']);
    const country = pickComponent(components, ['country']);

    const lat = typeof result?.geometry?.location?.lat === 'function'
        ? result.geometry.location.lat()
        : result?.geometry?.location?.lat;
    const lng = typeof result?.geometry?.location?.lng === 'function'
        ? result.geometry.location.lng()
        : result?.geometry?.location?.lng;

    return {
        address: result?.formatted_address || '',
        area,
        city,
        state,
        country,
        latitude: lat ?? null,
        longitude: lng ?? null,
        map_url: lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : '',
    };
}

export default function GoogleLocationPicker({ value = {}, onChange, error }) {
    const containerRef = useRef(null);
    const inputRef = useRef(null);
    const skipNextSearchRef = useRef(Boolean(value.address));
    const [query, setQuery] = useState(value.address || '');
    const [suggestions, setSuggestions] = useState([]);
    const [searching, setSearching] = useState(false);
    const [googleLoaded, setGoogleLoaded] = useState(false);

    useEffect(() => {
        if (value.address && value.address !== query) {
            skipNextSearchRef.current = true;
            setQuery(value.address);
        }
    }, [value.address]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setSuggestions([]);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Load Google Places Autocomplete if API key is configured
    useEffect(() => {
        if (!GOOGLE_API_KEY || typeof window === 'undefined') return;

        const initAutocomplete = () => {
            if (!window.google?.maps?.places || !inputRef.current) return;
            setGoogleLoaded(true);
            const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
                fields: ['address_components', 'formatted_address', 'geometry'],
            });
            autocomplete.addListener('place_changed', () => {
                const place = autocomplete.getPlace();
                if (!place) return;
                const parsed = extractFromGoogleResult(place);
                setQuery(parsed.address);
                onChange(parsed);
            });
        };

        if (window.google?.maps?.places) {
            initAutocomplete();
            return;
        }

        const existingScript = document.querySelector('script[data-xb-gmaps="1"]');
        if (existingScript) {
            existingScript.addEventListener('load', initAutocomplete);
            return;
        }

        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_API_KEY)}&libraries=places`;
        script.async = true;
        script.defer = true;
        script.dataset.xbGmaps = '1';
        script.onload = initAutocomplete;
        document.head.appendChild(script);
    }, []);

    // Fallback Nominatim search when Google API key is not configured
    useEffect(() => {
        if (googleLoaded || !query || query.trim().length < 3) {
            setSuggestions([]);
            return;
        }

        if (skipNextSearchRef.current) {
            skipNextSearchRef.current = false;
            return;
        }

        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(query.trim())}`
                );
                if (res.ok) {
                    const data = await res.json();
                    setSuggestions(Array.isArray(data) ? data : []);
                }
            } catch {
                // ignore offline/rate-limit
            } finally {
                setSearching(false);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [query, googleLoaded]);

    const handleSelectNominatim = (item) => {
        const addr = item.address || {};
        const lat = item.lat ? parseFloat(item.lat) : null;
        const lng = item.lon ? parseFloat(item.lon) : null;
        const parsed = {
            address: item.display_name || query,
            area: addr.suburb || addr.neighbourhood || addr.quarter || '',
            city: addr.city || addr.town || addr.village || addr.county || '',
            state: addr.state || addr.region || '',
            country: addr.country || '',
            latitude: lat,
            longitude: lng,
            map_url: lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : '',
        };
        skipNextSearchRef.current = true;
        setQuery(parsed.address);
        setSuggestions([]);
        onChange(parsed);
    };

    const handleInputChange = (text) => {
        skipNextSearchRef.current = false;
        setQuery(text);
        onChange({
            ...value,
            address: text,
        });
    };

    return (
        <div ref={containerRef} className="space-y-2 relative">
            <label className="block text-sm font-semibold text-gray-800">
                Address / Location *
            </label>
            <div className="relative">
                <i className="fa-solid fa-location-dot absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 text-sm"></i>
                <input
                    ref={inputRef}
                    type="text"
                    required
                    value={query}
                    onChange={(e) => handleInputChange(e.target.value)}
                    placeholder="Search street, society, or city (e.g. DHA Phase 6, Lahore)"
                    className="w-full rounded-xl border border-gray-300 bg-white pl-10 pr-10 py-2.5 text-sm focus:border-black focus:outline-none"
                />
                {searching && (
                    <i className="fa-solid fa-spinner fa-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                )}
            </div>

            {!googleLoaded && suggestions.length > 0 && (
                <div className="absolute z-30 w-full rounded-xl bg-white border border-gray-200 shadow-xl overflow-hidden">
                    {suggestions.map((item) => (
                        <button
                            key={item.place_id}
                            type="button"
                            onClick={() => handleSelectNominatim(item)}
                            className="w-full text-left px-3.5 py-2.5 text-xs text-gray-700 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 flex items-start gap-2"
                        >
                            <i className="fa-solid fa-map-pin text-blue-600 mt-0.5 shrink-0"></i>
                            <span className="line-clamp-2">{item.display_name}</span>
                        </button>
                    ))}
                </div>
            )}

            {(value.city || value.state || value.country) && (
                <div className="flex flex-wrap gap-2 pt-1">
                    {value.city && (
                        <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                            City: {value.city}
                        </span>
                    )}
                    {value.state && (
                        <span className="rounded-full bg-gray-100 border border-gray-200 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">
                            State: {value.state}
                        </span>
                    )}
                    {value.country && (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Country: {value.country}
                        </span>
                    )}
                </div>
            )}

            {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
    );
}

