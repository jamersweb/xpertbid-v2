<?php

namespace App\Services;

use App\Models\User;
use App\Support\Sso\SsoSignature;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SsoWebhookService
{
    public function dispatchUserUpdated(User $user): void
    {
        $this->dispatch('user.updated', [
            'user' => SsoSignature::userPayload($user),
        ]);
    }

    public function dispatchUserLoggedOut(int $userId): void
    {
        $this->dispatch('user.logged_out', [
            'user_id' => $userId,
        ]);
    }

    /**
     * @param array<string, mixed> $data
     */
    protected function dispatch(string $event, array $data): void
    {
        $clients = config('sso.clients', []);

        foreach ($clients as $clientKey => $client) {
            $webhookUrl = (string) ($client['webhook_url'] ?? '');
            $secret = (string) ($client['hmac_secret'] ?? '');

            if ($webhookUrl === '' || $secret === '') {
                continue;
            }

            $payload = json_encode([
                'event' => $event,
                'timestamp' => time(),
                'data' => $data,
            ], JSON_UNESCAPED_SLASHES);

            if ($payload === false) {
                continue;
            }

            $ts = time();
            $sig = SsoSignature::sign($ts, $payload, $secret);

            try {
                Http::timeout(3)
                    ->withHeaders([
                        'Content-Type' => 'application/json',
                        'X-SSO-Timestamp' => (string) $ts,
                        'X-SSO-Signature' => $sig,
                    ])
                    ->withBody($payload, 'application/json')
                    ->post($webhookUrl);
            } catch (\Throwable $e) {
                Log::warning('SSO webhook dispatch failed', [
                    'client' => $clientKey,
                    'event' => $event,
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }
}

