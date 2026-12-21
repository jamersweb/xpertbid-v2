<?php

namespace App\Services;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class XpertBidSsoService
{
    public function sign(int $timestamp, string $rawBody): string
    {
        return hash_hmac('sha256', $timestamp.'.'.$rawBody, (string) config('sso.hmac_secret'));
    }

    public function verifyWebhook(string $signature, int $timestamp, string $rawBody, int $maxAgeSeconds = 300): bool
    {
        $secret = (string) config('sso.hmac_secret');
        if ($secret === '' || $signature === '' || $timestamp <= 0) {
            return false;
        }

        if (abs(time() - $timestamp) > $maxAgeSeconds) {
            return false;
        }

        return hash_equals($this->sign($timestamp, $rawBody), $signature);
    }

    public function buildAuthorizeUrl(bool $silent = false, ?string $returnTo = null): string
    {
        $pkce = $this->createPkceSession($returnTo);

        $query = http_build_query(array_filter([
            'client_id' => config('sso.client_id'),
            'redirect_uri' => config('sso.redirect_uri'),
            'state' => $pkce['state'],
            'code_challenge' => $pkce['code_challenge'],
            'code_challenge_method' => 'S256',
            'prompt' => $silent ? 'none' : null,
        ], fn ($v) => $v !== null));

        return config('sso.xpertbid_url').'/sso/authorize?'.$query;
    }

    public function buildGoogleAuthorizeUrl(?string $returnTo = null): string
    {
        $pkce = $this->createPkceSession($returnTo);

        $query = http_build_query([
            'sso_client' => config('sso.client_id'),
            'redirect_uri' => config('sso.redirect_uri'),
            'state' => $pkce['state'],
            'code_challenge' => $pkce['code_challenge'],
            'code_challenge_method' => 'S256',
            'signup_source' => 'xpertbuilds',
        ]);

        return config('sso.xpertbid_url').'/auth/google?'.$query;
    }

    /**
     * @return array<string, mixed>
     */
    public function exchangeCode(string $code, string $codeVerifier): array
    {
        $payload = json_encode([
            'client_secret' => (string) config('sso.client_secret'),
            'code' => $code,
            'redirect_uri' => (string) config('sso.redirect_uri'),
            'code_verifier' => $codeVerifier,
        ], JSON_UNESCAPED_SLASHES) ?: '{}';

        $ts = time();
        $response = Http::timeout(10)
            ->withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'X-SSO-Client' => (string) config('sso.client_id'),
                'X-SSO-Timestamp' => (string) $ts,
                'X-SSO-Signature' => $this->sign($ts, $payload),
            ])
            ->withBody($payload, 'application/json')
            ->post(config('sso.xpertbid_url').'/api/sso/token');

        if (! $response->successful()) {
            throw new \RuntimeException($response->json('message') ?? 'SSO token exchange failed.');
        }

        return (array) $response->json('user', []);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function inAppRequest(string $endpoint, array $data): Response
    {
        $payload = json_encode($data, JSON_UNESCAPED_SLASHES) ?: '{}';
        $ts = time();

        return Http::timeout(12)
            ->withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'X-SSO-Client' => (string) config('sso.client_id'),
                'X-SSO-Timestamp' => (string) $ts,
                'X-SSO-Signature' => $this->sign($ts, $payload),
            ])
            ->withBody($payload, 'application/json')
            ->post(config('sso.xpertbid_url').'/api/sso/in-app/'.ltrim($endpoint, '/'));
    }

    public function buildLogoutUrl(string $redirectTo): string
    {
        $query = http_build_query([
            'client_id' => config('sso.client_id'),
            'redirect_to' => $redirectTo,
        ]);

        return config('sso.xpertbid_url').'/sso/logout?'.$query;
    }

    /**
     * @return array{xpertbid_url: string, client_id: string, redirect_uri: string, code_challenge: string}
     */
    public function createSilentPkceChallenge(): array
    {
        $pkce = $this->createPkceSession();

        return [
            'xpertbid_url' => (string) config('sso.xpertbid_url'),
            'client_id' => (string) config('sso.client_id'),
            'redirect_uri' => (string) config('sso.redirect_uri'),
            'code_challenge' => $pkce['code_challenge'],
        ];
    }

    /**
     * @return array{state: string, code_challenge: string}
     */
    protected function createPkceSession(?string $returnTo = null): array
    {
        $state = Str::random(40);
        $codeVerifier = Str::random(64);
        $codeChallenge = rtrim(strtr(base64_encode(hash('sha256', $codeVerifier, true)), '+/', '-_'), '=');

        session([
            'sso_state' => $state,
            'sso_code_verifier' => $codeVerifier,
            'sso_return_to' => $returnTo ?: url()->previous(),
        ]);

        return [
            'state' => $state,
            'code_challenge' => $codeChallenge,
        ];
    }
}

