<?php

namespace App\Services;

use App\Models\Currency;

class CurrencyConverterService
{
    public function rateToPkr(string $currencyCode): float
    {
        $code = strtoupper(trim($currencyCode));
        if ($code === '' || $code === 'PKR') {
            return 1.0;
        }

        $currency = Currency::query()->where('code', $code)->where('is_active', true)->first();
        if ($currency && $currency->rate_to_pkr > 0) {
            return (float) $currency->rate_to_pkr;
        }

        return match ($code) {
            'AED' => 75.80,
            'USD' => 278.50,
            default => 1.0,
        };
    }

    public function toPkr(?float $amount, string $currencyCode): ?float
    {
        if ($amount === null) {
            return null;
        }

        $rate = $this->rateToPkr($currencyCode);

        return round($amount * $rate, 2);
    }
}

