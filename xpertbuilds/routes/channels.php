<?php

use App\Models\Conversation;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('chat.{conversationId}', function ($user, $conversationId) {
    $role = strtolower((string) ($user->role ?? ''));
    if (in_array($role, ['admin', 'superadmin'], true)) {
        return true;
    }

    $conversation = Conversation::query()->find((int) $conversationId);
    if (! $conversation) {
        return false;
    }

    return (int) $conversation->user_one_id === (int) $user->id
        || (int) $conversation->user_two_id === (int) $user->id;
});

