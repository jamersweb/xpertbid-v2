<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ChatController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('Admin/Chat/Index', [
            'initialConversationId' => $request->integer('conversation_id') ?: null,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $from = $request->input('from');
        $to = $request->input('to');

        $query = Message::query()
            ->with([
                'conversation.userOne:id,name,email',
                'conversation.userTwo:id,name,email',
                'conversation.product:id,title',
                'sender:id,name,email',
            ])
            ->when($from, fn ($q) => $q->whereDate('created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('created_at', '<=', $to))
            ->orderBy('id');

        $filename = 'xpertbuilds_chat_export_'.now()->format('Ymd_His').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, [
                'Message ID',
                'Conversation ID',
                'Listing',
                'User One',
                'User Two',
                'Sender',
                'Type',
                'Message',
                'Attachment',
                'Read',
                'Sent At',
            ]);

            $query->chunk(500, function ($messages) use ($out) {
                foreach ($messages as $m) {
                    fputcsv($out, [
                        $m->id,
                        $m->conversation_id,
                        $m->conversation?->product?->title ?? 'General',
                        $m->conversation?->userOne?->name ?? '',
                        $m->conversation?->userTwo?->name ?? '',
                        $m->sender?->name ?? '',
                        $m->type,
                        $m->body ?? '',
                        $m->attachment_path ?? '',
                        $m->is_read ? 'Yes' : 'No',
                        $m->created_at?->toDateTimeString() ?? '',
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv',
        ]);
    }
}

