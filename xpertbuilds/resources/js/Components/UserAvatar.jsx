import React, { useState } from 'react';

const AVATAR_COLORS = [
    'bg-blue-600',
    'bg-emerald-600',
    'bg-violet-600',
    'bg-amber-600',
    'bg-rose-600',
    'bg-cyan-600',
    'bg-indigo-600',
    'bg-teal-600',
    'bg-fuchsia-600',
    'bg-orange-600',
];

function pickAvatarColor(name = '') {
    const str = String(name || 'U').trim();
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function UserAvatar({
    src,
    name = 'User',
    sizeClass = 'h-9 w-9',
    textSizeClass = 'text-xs',
    className = '',
}) {
    const [imgFailed, setImgFailed] = useState(false);

    const hasCustomSrc = Boolean(
        src &&
        !imgFailed &&
        !String(src).endsWith('/assets/images/user.jpg') &&
        !String(src).endsWith('user.jpg')
    );

    if (hasCustomSrc) {
        return (
            <img
                src={src}
                alt={name}
                onError={() => setImgFailed(true)}
                className={`${sizeClass} rounded-full object-cover border border-gray-200 shrink-0 ${className}`}
            />
        );
    }

    const initial = String(name || 'U').trim().charAt(0).toUpperCase() || 'U';
    const bgColor = pickAvatarColor(name);

    return (
        <span
            className={`${sizeClass} ${bgColor} text-white rounded-full inline-flex items-center justify-center font-bold uppercase shrink-0 select-none ${textSizeClass} ${className}`}
            aria-label={name}
        >
            {initial}
        </span>
    );
}

