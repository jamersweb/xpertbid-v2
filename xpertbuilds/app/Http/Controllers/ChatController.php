<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ChatController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Chat/Index', [
            'openConversationId' => $request->session()->pull('open_conversation_id'),
        ]);
    }

    public function open(Request $request, Conversation $conversation): RedirectResponse
    {
        $userId = (int) Auth::id();
        abort_unless(
            (int) $conversation->user_one_id === $userId || (int) $conversation->user_two_id === $userId,
            403
        );

        $request->session()->flash('open_conversation_id', $conversation->id);

        return redirect()->route('chat.index');
    }
}

