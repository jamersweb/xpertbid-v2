<?php

namespace App\Policies;

use App\Models\BuyerRequestOffer;
use App\Models\User;

class BuyerRequestOfferPolicy
{
    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, BuyerRequestOffer $offer): bool
    {
        return (int) $offer->seller_id === (int) $user->id;
    }

    public function delete(User $user, BuyerRequestOffer $offer): bool
    {
        return (int) $offer->seller_id === (int) $user->id;
    }
}

