<?php

namespace App\Policies;

use App\Models\BuyerRequest;
use App\Models\User;

class BuyerRequestPolicy
{
    public function view(?User $user, BuyerRequest $buyerRequest): bool
    {
        if ($buyerRequest->isOpen()) {
            return true;
        }

        if (! $user) {
            return false;
        }

        if ((int) $user->id === (int) $buyerRequest->user_id) {
            return true;
        }

        return $buyerRequest->offers()->where('seller_id', $user->id)->exists();
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, BuyerRequest $buyerRequest): bool
    {
        return (int) $user->id === (int) $buyerRequest->user_id
            && $buyerRequest->status !== BuyerRequest::STATUS_FULFILLED;
    }

    public function close(User $user, BuyerRequest $buyerRequest): bool
    {
        return (int) $user->id === (int) $buyerRequest->user_id;
    }

    public function acceptOffer(User $user, BuyerRequest $buyerRequest): bool
    {
        return (int) $user->id === (int) $buyerRequest->user_id;
    }

    public function rejectOffer(User $user, BuyerRequest $buyerRequest): bool
    {
        return (int) $user->id === (int) $buyerRequest->user_id;
    }
}

