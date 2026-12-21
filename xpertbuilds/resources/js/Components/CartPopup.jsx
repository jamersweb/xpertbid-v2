import React, { useEffect, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useCart } from '@/Contexts/CartContext';

const resolveImg = (path) => {
    if (!path) return '/assets/images/newwban1.webp';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) return path;
    return `/storage/${path}`;
};

export default function CartPopup() {
    const { items, itemCount, subtotal, removeFromCart } = useCart();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const handleOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label="Shopping Cart"
                title="Cart"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {itemCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] rounded-full bg-[#43ACE9] text-white text-[10px] font-bold flex items-center justify-center px-1">
                        {itemCount > 99 ? '99+' : itemCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="fixed inset-x-3 top-20 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                        <span className="text-sm font-bold text-[#23262F]">
                            Shopping Cart ({itemCount})
                        </span>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-gray-400 hover:text-gray-700 text-xs cursor-pointer"
                            aria-label="Close cart"
                        >
                            <i className="fa-solid fa-xmark" />
                        </button>
                    </div>

                    {items.length === 0 ? (
                        <div className="p-6 text-center space-y-2">
                            <i className="fa-solid fa-cart-shopping text-3xl text-slate-200" />
                            <p className="text-xs text-slate-500">Your cart is empty.</p>
                            <Link
                                href="/marketplace"
                                onClick={() => setOpen(false)}
                                className="inline-block text-xs font-bold text-[#43ACE9] hover:underline"
                            >
                                Browse Marketplace
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                                {items.map((item) => (
                                    <div key={item.id} className="p-3 flex items-center gap-3">
                                        <img
                                            src={resolveImg(item.image)}
                                            alt={item.title}
                                            className="h-12 w-14 rounded-lg object-cover border border-gray-200 shrink-0"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <Link
                                                href={`/product/${item.slug || item.listing_id}`}
                                                onClick={() => setOpen(false)}
                                                className="text-xs font-bold text-[#23262F] hover:text-[#43ACE9] line-clamp-1"
                                            >
                                                {item.title}
                                            </Link>
                                            {item.variation_name && (
                                                <div className="text-[10px] text-slate-400 truncate">
                                                    {item.variation_name}
                                                </div>
                                            )}
                                            <div className="text-xs font-semibold text-slate-700 mt-0.5">
                                                {item.quantity} &times; {Number(item.price).toLocaleString()} PKR
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeFromCart(item.id)}
                                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                            aria-label="Remove item"
                                        >
                                            <i className="fa-solid fa-trash text-xs" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="p-3.5 bg-slate-50 border-t border-gray-100 space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-semibold text-slate-600">Subtotal</span>
                                    <span className="font-extrabold text-[#23262F]">
                                        {Math.round(subtotal).toLocaleString()} PKR
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <Link
                                        href={route('cart.index')}
                                        onClick={() => setOpen(false)}
                                        className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 py-2 text-center text-xs font-bold text-[#23262F]"
                                    >
                                        View Cart
                                    </Link>
                                    <Link
                                        href={route('checkout.index')}
                                        onClick={() => setOpen(false)}
                                        className="rounded-xl bg-[#23262F] hover:bg-black py-2 text-center text-xs font-bold text-white"
                                    >
                                        Checkout
                                    </Link>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

