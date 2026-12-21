<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Conversation extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_one_id',
        'user_two_id',
        'product_id',
        'buyer_request_offer_id',
        'user_one_deleted',
        'user_two_deleted',
        'user_one_important',
        'user_two_important',
    ];

    protected function casts(): array
    {
        return [
            'user_one_deleted' => 'boolean',
            'user_two_deleted' => 'boolean',
            'user_one_important' => 'boolean',
            'user_two_important' => 'boolean',
        ];
    }

    public function messages()
    {
        return $this->hasMany(Message::class);
    }

    public function userOne()
    {
        return $this->belongsTo(User::class, 'user_one_id');
    }

    public function userTwo()
    {
        return $this->belongsTo(User::class, 'user_two_id');
    }

    public function product()
    {
        return $this->belongsTo(Listing::class, 'product_id');
    }

    public function buyerRequestOffer()
    {
        return $this->belongsTo(BuyerRequestOffer::class, 'buyer_request_offer_id');
    }
}

