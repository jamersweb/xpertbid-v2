<?php

namespace App\Services;

use App\Mail\BuyerRequestAlertMail;
use App\Models\BuyerRequest;
use App\Models\BuyerRequestAlertLog;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class BuyerRequestAlertSender
{
    public function send(
        User $recipient,
        ?BuyerRequest $buyerRequest,
        string $alertKey,
        string $subject,
        string $message,
        ?string $actionUrl = null
    ): void {
        $this->sendChannel('email', $recipient, $buyerRequest, $alertKey, $subject, $message, $actionUrl);
        $this->sendChannel('whatsapp', $recipient, $buyerRequest, $alertKey, $subject, $message, $actionUrl);
    }

    public function sendChannel(
        string $channel,
        User $recipient,
        ?BuyerRequest $buyerRequest,
        string $alertKey,
        string $subject,
        string $message,
        ?string $actionUrl = null
    ): BuyerRequestAlertLog {
        if ($channel === 'email') {
            $destination = trim((string) ($recipient->email ?? ''));
            if ($destination === '') {
                return BuyerRequestAlertLog::create([
                    'buyer_request_id' => $buyerRequest?->id,
                    'user_id' => $recipient->id,
                    'channel' => 'email',
                    'alert_key' => $alertKey,
                    'destination' => null,
                    'subject' => $subject,
                    'body' => $message,
                    'status' => 'skipped',
                    'failure_reason' => 'Recipient has no email address.',
                    'sent_at' => now(),
                ]);
            }

            try {
                Mail::to($destination)->send(new BuyerRequestAlertMail(
                    alertSubject: $subject,
                    heading: $subject,
                    messageLine: $message,
                    actionUrl: $actionUrl,
                ));

                return BuyerRequestAlertLog::create([
                    'buyer_request_id' => $buyerRequest?->id,
                    'user_id' => $recipient->id,
                    'channel' => 'email',
                    'alert_key' => $alertKey,
                    'destination' => $destination,
                    'subject' => $subject,
                    'body' => $message,
                    'status' => 'sent',
                    'sent_at' => now(),
                ]);
            } catch (\Throwable $e) {
                Log::warning('BuyerRequest email alert failed', [
                    'user_id' => $recipient->id,
                    'alert_key' => $alertKey,
                    'error' => $e->getMessage(),
                ]);

                return BuyerRequestAlertLog::create([
                    'buyer_request_id' => $buyerRequest?->id,
                    'user_id' => $recipient->id,
                    'channel' => 'email',
                    'alert_key' => $alertKey,
                    'destination' => $destination,
                    'subject' => $subject,
                    'body' => $message,
                    'status' => 'failed',
                    'failure_reason' => $e->getMessage(),
                    'sent_at' => now(),
                ]);
            }
        }

        $phone = trim((string) ($recipient->phone ?? ''));
        if ($phone === '') {
            return BuyerRequestAlertLog::create([
                'buyer_request_id' => $buyerRequest?->id,
                'user_id' => $recipient->id,
                'channel' => 'whatsapp',
                'alert_key' => $alertKey,
                'destination' => null,
                'subject' => $subject,
                'body' => $message,
                'status' => 'skipped',
                'failure_reason' => 'Recipient has no phone number.',
                'sent_at' => now(),
            ]);
        }

        $msgpk = app(MsgpkService::class);
        if (! $msgpk->isConfigured()) {
            return BuyerRequestAlertLog::create([
                'buyer_request_id' => $buyerRequest?->id,
                'user_id' => $recipient->id,
                'channel' => 'whatsapp',
                'alert_key' => $alertKey,
                'destination' => $phone,
                'subject' => $subject,
                'body' => $message,
                'status' => 'skipped',
                'failure_reason' => 'WhatsApp gateway is not configured (MSGPK_ENABLED / MSG_PK_API_KEY).',
                'sent_at' => now(),
            ]);
        }

        $waText = "*{$subject}*\n\n{$message}" . ($actionUrl ? "\n\n{$actionUrl}" : '');
        $res = $msgpk->sendWhatsAppDetailed($phone, $waText);

        return BuyerRequestAlertLog::create([
            'buyer_request_id' => $buyerRequest?->id,
            'user_id' => $recipient->id,
            'channel' => 'whatsapp',
            'alert_key' => $alertKey,
            'destination' => $res['mobile'] ?: $phone,
            'subject' => $subject,
            'body' => $waText,
            'status' => $res['success'] ? 'sent' : 'failed',
            'failure_reason' => $res['error'],
            'sent_at' => now(),
        ]);
    }
}

