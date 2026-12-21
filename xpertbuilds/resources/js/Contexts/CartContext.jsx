import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { router, usePage } from '@inertiajs/react';

const GUEST_CART_KEY = 'xb_guest_cart';

const CartContext = createContext({
    items: [],
    itemCount: 0,
    subtotal: 0,
    loading: false,
    addToCart: async () => false,
    updateQuantity: async () => {},
    removeFromCart: async () => {},
    clearGuestCart: () => {},
});

const readGuestCart = () => {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(GUEST_CART_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeGuestCart = (items) => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    } catch {
        // ignore storage quota errors
    }
};

const notifyToast = (message, type = 'success') => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('xb-toast', { detail: { type, message } }));
    }
};

export function CartProvider({ children }) {
    const { auth, cart: serverCart = [] } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);

    const [guestItems, setGuestItems] = useState(() => readGuestCart());
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const onStorage = (e) => {
            if (e.key === GUEST_CART_KEY) {
                setGuestItems(readGuestCart());
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const items = isAuthenticated ? (Array.isArray(serverCart) ? serverCart : []) : guestItems;

    const itemCount = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.quantity || 1), 0),
        [items]
    );

    const subtotal = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0),
        [items]
    );

    const addToCart = useCallback(
        async (listing, { variationName = null, quantity = 1, unitPrice = null, redirectToCheckout = false } = {}) => {
            if (!listing?.id) return false;
            const qty = Math.max(1, Number(quantity || 1));

            if (isAuthenticated) {
                setLoading(true);
                try {
                    await axios.post(route('cart.add'), {
                        listing_id: listing.id,
                        variation_name: variationName,
                        quantity: qty,
                    });
                    router.reload({ only: ['cart'] });
                    notifyToast('Added to cart.');
                    if (redirectToCheckout) {
                        router.visit(route('checkout.index'));
                    }
                    return true;
                } catch (err) {
                    const msg = err?.response?.data?.message || 'Could not add item to cart.';
                    notifyToast(msg, 'error');
                    return false;
                } finally {
                    setLoading(false);
                }
            }

            // Guest localStorage cart
            const stockLimit = listing.stock !== null && listing.stock !== undefined ? Number(listing.stock) : null;
            const current = readGuestCart();
            const matchIdx = current.findIndex(
                (i) => Number(i.listing_id) === Number(listing.id) && (i.variation_name || null) === (variationName || null)
            );

            const existingQty = matchIdx >= 0 ? Number(current[matchIdx].quantity || 1) : 0;
            const nextQty = existingQty + qty;
            if (stockLimit !== null && nextQty > stockLimit) {
                notifyToast(stockLimit <= 0 ? 'This item is out of stock.' : `Only ${stockLimit} left in stock.`, 'error');
                return false;
            }

            const images = Array.isArray(listing.images) ? listing.images : [];
            const nextList = [...current];
            if (matchIdx >= 0) {
                nextList[matchIdx] = {
                    ...nextList[matchIdx],
                    quantity: nextQty,
                    price: unitPrice !== null ? Number(unitPrice) : Number(nextList[matchIdx].price),
                };
            } else {
                nextList.unshift({
                    id: `guest-${listing.id}-${variationName || 'default'}`,
                    listing_id: listing.id,
                    variation_name: variationName || null,
                    type: listing.list_type === 'auction' ? 'auction' : 'product',
                    quantity: qty,
                    price: unitPrice !== null ? Number(unitPrice) : Number(listing.price || 0),
                    title: listing.title,
                    slug: listing.slug,
                    image: images[0] || null,
                    stock: stockLimit,
                    list_type: listing.list_type,
                });
            }

            writeGuestCart(nextList);
            setGuestItems(nextList);
            notifyToast('Added to cart.');
            if (redirectToCheckout) {
                router.visit(route('checkout.index'));
            }
            return true;
        },
        [isAuthenticated]
    );

    const updateQuantity = useCallback(
        async (itemId, nextQty) => {
            const qty = Math.max(1, Number(nextQty || 1));
            if (isAuthenticated) {
                try {
                    await axios.put(route('cart.update', itemId), { quantity: qty });
                    router.reload({ only: ['cart'] });
                } catch (err) {
                    notifyToast(err?.response?.data?.message || 'Could not update quantity.', 'error');
                }
                return;
            }

            const current = readGuestCart();
            const updated = current.map((item) => {
                if (item.id !== itemId) return item;
                if (item.stock !== null && item.stock !== undefined && qty > Number(item.stock)) {
                    notifyToast(`Only ${item.stock} available in stock.`, 'error');
                    return item;
                }
                return { ...item, quantity: qty };
            });
            writeGuestCart(updated);
            setGuestItems(updated);
        },
        [isAuthenticated]
    );

    const removeFromCart = useCallback(
        async (itemId) => {
            if (isAuthenticated) {
                try {
                    await axios.delete(route('cart.remove', itemId));
                    router.reload({ only: ['cart'] });
                    notifyToast('Item removed from cart.');
                } catch {
                    notifyToast('Could not remove item.', 'error');
                }
                return;
            }

            const updated = readGuestCart().filter((item) => item.id !== itemId);
            writeGuestCart(updated);
            setGuestItems(updated);
            notifyToast('Item removed from cart.');
        },
        [isAuthenticated]
    );

    const clearGuestCart = useCallback(() => {
        writeGuestCart([]);
        setGuestItems([]);
    }, []);

    return (
        <CartContext.Provider
            value={{
                items,
                itemCount,
                subtotal,
                loading,
                addToCart,
                updateQuantity,
                removeFromCart,
                clearGuestCart,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    return useContext(CartContext);
}

