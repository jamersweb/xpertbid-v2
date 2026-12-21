import React, { useState } from 'react';
import UserAvatar from '@/Components/UserAvatar';

export default function ListingCard({ item }) {
    const [liked, setLiked] = useState(false);

    return (
        <div className="w-full rounded-2xl bg-white p-3.5 shadow-[0_2px_16px_rgba(15,23,42,0.05)] border border-gray-100 flex flex-col">
            {/* Image Box with Top-Right Heart */}
            <div className="relative h-44 rounded-xl overflow-hidden bg-gray-100 mb-3">
                <img
                    src={item.image || '/assets/images/newwban1.webp'}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                />
                <button
                    type="button"
                    onClick={() => setLiked((prev) => !prev)}
                    aria-label="Save listing"
                    className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-white shadow-md flex items-center justify-center text-gray-500 hover:text-rose-500 transition-colors"
                >
                    <i className={`${liked ? 'fa-solid text-rose-500' : 'fa-regular'} fa-heart text-sm`}></i>
                </button>
            </div>

            {/* Owner Row */}
            <div className="flex items-center gap-2 mb-2">
                <UserAvatar
                    src={item.ownerAvatar}
                    name={item.ownerName}
                    sizeClass="h-6 w-6"
                    textSizeClass="text-[10px]"
                />
                <span className="text-xs font-medium text-gray-700 truncate">{item.ownerName}</span>
                {item.verified && (
                    <i className="fa-solid fa-circle-check text-[#2563EB] text-xs shrink-0" title="Verified"></i>
                )}
            </div>

            {/* Title */}
            <h3 className="text-[15px] font-extrabold text-[#1D2433] uppercase tracking-tight line-clamp-1 mb-3">
                {item.title}
            </h3>

            {/* Price & CTA Row */}
            <div className="mt-auto flex items-end justify-between gap-2">
                <div>
                    <div className="text-xs text-gray-500 mb-0.5">Price</div>
                    <div className="text-sm font-medium text-gray-700">{item.price}</div>
                </div>
                <a
                    href="https://wa.me/923022113202"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-[#23262F] hover:bg-black text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                    {item.ctaLabel || 'Buy Now'}
                </a>
            </div>
        </div>
    );
}
