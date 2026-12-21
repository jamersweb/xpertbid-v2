<?php

namespace Database\Seeders;

use App\Models\Currency;
use Illuminate\Database\Seeder;

class CurrencySeeder extends Seeder
{
    public function run(): void
    {
        $currencies = [
            ['code' => 'PKR', 'symbol' => 'Rs', 'rate_to_pkr' => 1.0, 'is_active' => true],
            ['code' => 'AED', 'symbol' => 'AED', 'rate_to_pkr' => 75.80, 'is_active' => true],
            ['code' => 'USD', 'symbol' => '$', 'rate_to_pkr' => 278.50, 'is_active' => true],
        ];

        foreach ($currencies as $currency) {
            Currency::updateOrCreate(['code' => $currency['code']], $currency);
        }
    }
}

