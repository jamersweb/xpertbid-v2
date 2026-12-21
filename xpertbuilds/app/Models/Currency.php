<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Currency extends Model
{
    protected $fillable = [
        'code',
        'symbol',
        'rate_to_pkr',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'rate_to_pkr' => 'float',
            'is_active' => 'boolean',
        ];
    }
}

