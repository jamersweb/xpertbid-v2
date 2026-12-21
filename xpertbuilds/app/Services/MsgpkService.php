<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class MsgpkService
{
    protected ?string $apiKey;
    protected string $baseUrl;
    protected bool $enabled;

    public function __construct()
    {
        $this->apiKey = config('services.msgpk.api_key');
        $this->baseUrl = (string) config('services.msgpk.base_url', 'https://msgpk.com/api/send.php');
        $this->enabled = (bool) config('services.msgpk.enabled', false);
    }

    public function isConfigured(): bool
    {
        return $this->enabled && ! empty($this->apiKey);
    }

    public function normalizeMobile(string $mobile): string
    {
        $clean = preg_replace('/[^0-9]/', '', $mobile);

        if (empty($clean)) {
            return '';
        }

        if (str_starts_with($clean, '00')) {
            $clean = substr($clean, 2);
        }

        if (str_starts_with($clean, '0') && strlen($clean) === 11) {
            $clean = '92' . substr($clean, 1);
        } elseif (strlen($clean) === 10 && str_starts_with($clean, '3')) {
            $clean = '92' . $clean;
        }

        return $clean;
    }

    /**
     * @return array{success: bool, error: ?string, response: ?string, mobile: string}
     */
    public function sendDetailed(string $mobile, string $message, int $type = 0): array
    {
        $cleanMobile = $this->normalizeMobile($mobile);

        if (! $this->isConfigured()) {
            return [
                'success' => false,
                'error' => 'WhatsApp/SMS gateway is disabled or MSG_PK_API_KEY is missing.',
                'response' => null,
                'mobile' => $cleanMobile ?: $mobile,
            ];
        }

        if (empty($cleanMobile) || strlen($cleanMobile) < 10) {
            return [
                'success' => false,
                'error' => "Invalid recipient phone number format: '{$mobile}'",
                'response' => null,
                'mobile' => $cleanMobile ?: $mobile,
            ];
        }

        try {
            $http = Http::asForm()->timeout(15);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            $response = $http->post($this->baseUrl, [
                'api_key' => $this->apiKey,
                'mobile' => $cleanMobile,
                'message' => $message,
                'priority' => 0,
                'type' => $type,
            ]);

            $body = trim((string) $response->body());

            if (! $response->successful()) {
                $error = "HTTP error {$response->status()}: " . Str::limit($body, 255);
                Log::error("Msgpk: HTTP error to {$cleanMobile}. Status: {$response->status()}");

                return [
                    'success' => false,
                    'error' => $error,
                    'response' => $body,
                    'mobile' => $cleanMobile,
                ];
            }

            $json = $response->json();
            if (is_array($json)) {
                $isSuccess = isset($json['success'])
                    && in_array($json['success'], ['true', true, 1, '1'], true);

                if (! $isSuccess) {
                    $errorDetail = $json['results'][0]['error']
                        ?? ($json['message']
                        ?? ($json['error'] ?? 'Gateway returned failure'));

                    return [
                        'success' => false,
                        'error' => "Msgpk error: {$errorDetail}",
                        'response' => $body,
                        'mobile' => $cleanMobile,
                    ];
                }

                return [
                    'success' => true,
                    'error' => null,
                    'response' => $body,
                    'mobile' => $cleanMobile,
                ];
            }

            $lower = strtolower($body);
            if (
                str_contains($lower, 'error') ||
                str_contains($lower, 'invalid') ||
                str_contains($lower, 'fail') ||
                $body === '0' ||
                $body === ''
            ) {
                return [
                    'success' => false,
                    'error' => 'Msgpk error: ' . ($body !== '' ? Str::limit($body, 255) : 'Empty response'),
                    'response' => $body,
                    'mobile' => $cleanMobile,
                ];
            }

            return [
                'success' => true,
                'error' => null,
                'response' => $body,
                'mobile' => $cleanMobile,
            ];
        } catch (\Throwable $e) {
            Log::error("Msgpk: Exception sending to {$cleanMobile}: " . $e->getMessage());

            return [
                'success' => false,
                'error' => 'Exception calling Msgpk gateway: ' . $e->getMessage(),
                'response' => null,
                'mobile' => $cleanMobile,
            ];
        }
    }

    public function sendMessage(string $mobile, string $message): bool
    {
        return $this->sendDetailed($mobile, $message, 0)['success'];
    }

    public function sendWhatsApp(string $mobile, string $message): bool
    {
        return $this->sendDetailed($mobile, $message, 2)['success'];
    }

    /**
     * @return array{success: bool, error: ?string, response: ?string, mobile: string}
     */
    public function sendWhatsAppDetailed(string $mobile, string $message): array
    {
        return $this->sendDetailed($mobile, $message, 2);
    }

    public function sendOtp(string $mobile, string|int $otp, int $type = 2): bool
    {
        return $this->sendDetailed($mobile, "Your XpertBuilds verification code is: {$otp}", $type)['success'];
    }
}

