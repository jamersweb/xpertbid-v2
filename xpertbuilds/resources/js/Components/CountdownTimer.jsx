import React, { useEffect, useState } from 'react';

function calcRemaining(endDate) {
    if (!endDate) return null;
    const target = new Date(endDate).getTime();
    if (Number.isNaN(target)) return null;
    const diff = target - Date.now();
    if (diff <= 0) return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
    return {
        expired: false,
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
    };
}

export default function CountdownTimer({ endDate, compact = false, overlay = false, cardOverlay = false, onExpire }) {
    const [remaining, setRemaining] = useState(() => calcRemaining(endDate));

    useEffect(() => {
        setRemaining(calcRemaining(endDate));
        if (!endDate) return undefined;

        const id = setInterval(() => {
            const next = calcRemaining(endDate);
            setRemaining(next);
            if (next?.expired) {
                clearInterval(id);
                onExpire?.();
            }
        }, 1000);

        return () => clearInterval(id);
    }, [endDate]);

    if (!remaining) return null;

    if (remaining.expired) {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow">
                <i className="fa-regular fa-clock" />
                Ended
            </span>
        );
    }

    const pad = (n) => String(n).padStart(2, '0');

    if (cardOverlay) {
        return (
            <div className="w-full flex items-center justify-around rounded-xl bg-black/55 backdrop-blur-xs text-white px-3 py-1.5 shadow-lg">
                {[
                    { label: 'DAYS', value: remaining.days },
                    { label: 'HOURS', value: remaining.hours },
                    { label: 'MINUTES', value: remaining.minutes },
                    { label: 'SECONDS', value: remaining.seconds },
                ].map((item) => (
                    <div key={item.label} className="text-center">
                        <div className="text-sm font-extrabold tabular-nums leading-tight">
                            {item.value}
                        </div>
                        <div className="text-[8px] font-semibold tracking-wider text-white/85 uppercase mt-0.5">
                            {item.label}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (overlay) {
        return (
            <div className="inline-flex items-center gap-4 sm:gap-6 rounded-xl bg-[#1A1D24]/95 backdrop-blur-xs text-white px-5 py-2.5 shadow-xl">
                {[
                    { label: 'DAYS', value: remaining.days },
                    { label: 'HOURS', value: remaining.hours },
                    { label: 'MINUTES', value: remaining.minutes },
                    { label: 'SECONDS', value: remaining.seconds },
                ].map((item) => (
                    <div key={item.label} className="text-center min-w-[36px]">
                        <div className="text-base sm:text-lg font-extrabold tabular-nums leading-tight">
                            {item.value}
                        </div>
                        <div className="text-[9px] font-semibold tracking-wider text-gray-300 uppercase mt-0.5">
                            {item.label}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (compact) {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/80 backdrop-blur-xs px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                <i className="fa-regular fa-clock text-amber-400" />
                {remaining.days > 0 ? `${remaining.days}d ` : ''}
                {pad(remaining.hours)}:{pad(remaining.minutes)}:{pad(remaining.seconds)}
            </span>
        );
    }

    return (
        <div className="grid grid-cols-4 gap-2 text-center">
            {[
                { label: 'Days', value: remaining.days },
                { label: 'Hours', value: pad(remaining.hours) },
                { label: 'Mins', value: pad(remaining.minutes) },
                { label: 'Secs', value: pad(remaining.seconds) },
            ].map((item) => (
                <div key={item.label} className="rounded-xl bg-gray-900 text-white py-2 px-1">
                    <div className="text-base sm:text-lg font-extrabold tabular-nums leading-none">{item.value}</div>
                    <div className="text-[10px] uppercase tracking-wider text-gray-400 mt-1">{item.label}</div>
                </div>
            ))}
        </div>
    );
}
