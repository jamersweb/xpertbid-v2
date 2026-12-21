import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';

export default function useCurrency() {
    const { currencies = [] } = usePage().props;
    const [currency, setCurrency] = useState('PKR');

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;
        const syncCurrency = () => {
            const saved = localStorage.getItem('xb_currency');
            if (saved) setCurrency(saved);
        };
        syncCurrency();
        window.addEventListener('xb-currency-change', syncCurrency);
        return () => window.removeEventListener('xb-currency-change', syncCurrency);
    }, []);

    const formatPrice = (pkrAmount) => {
        const num = Number(pkrAmount || 0);
        if (currency === 'PKR') {
            return `${num.toLocaleString()} PKR`;
        }
        const match = (currencies || []).find((c) => String(c.code).toUpperCase() === currency);
        if (match && Number(match.exchange_rate) > 0) {
            const converted = num * Number(match.exchange_rate);
            return `${converted.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
        }
        return `${num.toLocaleString()} PKR`;
    };

    return { currency, formatPrice };
}

