<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BuyerRequestAlertLog;
use App\Services\BuyerRequestAlertSender;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BuyerRequestAlertLogController extends Controller
{
    public function index(Request $request)
    {
        $channel = trim((string) $request->input('channel', ''));
        $status = trim((string) $request->input('status', ''));
        $search = trim((string) $request->input('search', ''));

        $logs = BuyerRequestAlertLog::query()
            ->with([
                'buyerRequest:id,title,slug',
                'user:id,name,email',
            ])
            ->when($channel !== '', fn ($q) => $q->where('channel', $channel))
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('destination', 'like', "%{$search}%")
                        ->orWhere('subject', 'like', "%{$search}%")
                        ->orWhere('alert_key', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('Admin/BuyerRequestAlerts/Index', [
            'logs' => $logs,
            'filters' => [
                'channel' => $channel,
                'status' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function show(BuyerRequestAlertLog $log)
    {
        $log->load(['buyerRequest:id,title,slug', 'user:id,name,email,phone']);

        return Inertia::render('Admin/BuyerRequestAlerts/Show', [
            'log' => $log,
        ]);
    }

    public function resend(BuyerRequestAlertLog $log, BuyerRequestAlertSender $sender)
    {
        $log->load(['user', 'buyerRequest']);
        if (! $log->user) {
            return redirect()->back()->with('error', 'Recipient user no longer exists.');
        }

        $actionUrl = $log->buyerRequest ? route('buyer-requests.show', $log->buyerRequest->slug) : null;
        $newLog = $sender->sendChannel(
            $log->channel,
            $log->user,
            $log->buyerRequest,
            $log->alert_key,
            $log->subject ?: 'Buyer Request Alert',
            $log->body ?: '',
            $actionUrl
        );

        return redirect()
            ->route('admin.buyer-request-alerts.show', $newLog->id)
            ->with($newLog->status === 'sent' ? 'success' : 'info', "Alert resend attempt status: {$newLog->status}.");
    }

    public function export(Request $request): StreamedResponse
    {
        $channel = trim((string) $request->input('channel', ''));
        $status = trim((string) $request->input('status', ''));

        $logs = BuyerRequestAlertLog::query()
            ->with(['buyerRequest:id,title', 'user:id,name,email'])
            ->when($channel !== '', fn ($q) => $q->where('channel', $channel))
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->get();

        return response()->streamDownload(function () use ($logs) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Channel', 'Alert Key', 'Status', 'Recipient', 'Destination', 'Subject', 'Request', 'Sent At', 'Failure Reason']);
            foreach ($logs as $log) {
                fputcsv($out, [
                    $log->id,
                    $log->channel,
                    $log->alert_key,
                    $log->status,
                    $log->user?->name ?? '-',
                    $log->destination ?? '-',
                    $log->subject ?? '-',
                    $log->buyerRequest?->title ?? '-',
                    $log->sent_at?->toDateTimeString() ?? '-',
                    $log->failure_reason ?? '',
                ]);
            }
            fclose($out);
        }, 'buyer_request_alerts_' . date('Ymd_His') . '.csv', ['Content-Type' => 'text/csv']);
    }
}

