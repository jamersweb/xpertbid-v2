<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\XpertBidSsoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class SsoClientController extends Controller
{
    public function __construct(
        protected XpertBidSsoService $sso
    ) {}

    public function redirect(Request $request): RedirectResponse
    {
        $returnTo = $request->query('return_to');

        return redirect()->away($this->sso->buildAuthorizeUrl(false, is_string($returnTo) ? $returnTo : null));
    }

    public function silentCheck(Request $request): RedirectResponse
    {
        if (Auth::check()) {
            return redirect()->route('home');
        }

        $returnTo = $request->query('return_to', route('home'));

        return redirect()->away($this->sso->buildAuthorizeUrl(true, is_string($returnTo) ? $returnTo : route('home')));
    }

    public function silentChallenge(): JsonResponse
    {
        if (Auth::check()) {
            return response()->json(['already_authenticated' => true]);
        }

        return response()->json($this->sso->createSilentPkceChallenge());
    }

    public function silentExchange(Request $request): JsonResponse
    {
        $code = (string) $request->input('code', '');
        $codeVerifier = (string) session()->pull('sso_code_verifier', '');
        session()->forget(['sso_state', 'sso_return_to']);

        if ($code === '' || $codeVerifier === '') {
            return response()->json(['authenticated' => false], 400);
        }

        try {
            $userPayload = $this->sso->exchangeCode($code, $codeVerifier);
        } catch (\Throwable $e) {
            return response()->json(['authenticated' => false, 'message' => $e->getMessage()], 400);
        }

        if (empty($userPayload['id'])) {
            return response()->json(['authenticated' => false], 400);
        }

        $user = User::syncFromXpertBid($userPayload);
        Auth::login($user, true);
        $request->session()->regenerate();
        session(['sso_silent_checked_at' => time()]);

        return response()->json(['authenticated' => true]);
    }

    public function googleRedirect(Request $request): RedirectResponse
    {
        $returnTo = $request->query('return_to', route('home'));

        return redirect()->away($this->sso->buildGoogleAuthorizeUrl(is_string($returnTo) ? $returnTo : route('home')));
    }

    public function callback(Request $request): RedirectResponse
    {
        $state = (string) $request->query('state', '');
        $expectedState = (string) session()->pull('sso_state', '');
        $codeVerifier = (string) session()->pull('sso_code_verifier', '');
        $returnTo = (string) session()->pull('sso_return_to', route('home'));

        session(['sso_silent_checked_at' => time()]);

        if ($state === '' || $expectedState === '' || ! hash_equals($expectedState, $state)) {
            return redirect()->route('home')->with('error', 'SSO state validation failed.');
        }

        if ($request->filled('error')) {
            return redirect()->to($this->safeLocalUrl($returnTo));
        }

        $code = (string) $request->query('code', '');
        if ($code === '' || $codeVerifier === '') {
            return redirect()->route('home')->with('error', 'Invalid SSO callback.');
        }

        try {
            $userPayload = $this->sso->exchangeCode($code, $codeVerifier);
        } catch (\Throwable $e) {
            return redirect()->route('home')->with('error', $e->getMessage());
        }

        if (empty($userPayload['id'])) {
            return redirect()->route('home')->with('error', 'Unable to load XpertBid account.');
        }

        $user = User::syncFromXpertBid($userPayload);
        Auth::login($user, true);
        $request->session()->regenerate();

        return redirect()->to($this->safeLocalUrl($returnTo));
    }

    public function login(Request $request): JsonResponse
    {
        $identifier = trim((string) $request->input('email', ''));
        $password = (string) $request->input('password', '');

        if ($identifier !== '' && $password !== '') {
            $localUser = User::query()
                ->where(function ($q) use ($identifier) {
                    $q->where('email', $identifier)->orWhere('phone', $identifier);
                })
                ->whereNotNull('password')
                ->first();

            if ($localUser && Hash::check($password, (string) $localUser->password)) {
                Auth::login($localUser, true);
                $request->session()->regenerate();
                session(['sso_silent_checked_at' => time()]);

                $canAdmin = in_array(strtolower((string) $localUser->role), ['admin', 'superadmin'], true)
                    || $localUser->hasAnyRole(['superadmin', 'admin'])
                    || $localUser->getAllPermissions()->isNotEmpty();

                return response()->json([
                    'message' => 'Authenticated.',
                    'user' => $localUser->only([
                        'id',
                        'xpertbid_user_id',
                        'name',
                        'email',
                        'phone',
                        'profile_pic',
                        'role',
                        'is_corporate_verified',
                        'is_verified',
                        'verification_type',
                    ]),
                    'redirect_to' => $canAdmin ? route('admin.dashboard') : null,
                ]);
            }
        }

        $response = $this->sso->inAppRequest('login', $request->only(['email', 'password', 'remember', 'return_to']));

        return $this->handleInAppAuthResponse($request, $response->status(), $response->json() ?? []);
    }

    public function register(Request $request): JsonResponse
    {
        $response = $this->sso->inAppRequest('register', $request->only([
            'register_via',
            'name',
            'email',
            'phone',
            'password',
            'return_to',
        ]));

        return $this->handleInAppAuthResponse($request, $response->status(), $response->json() ?? []);
    }

    public function sendOtp(Request $request): JsonResponse
    {
        $response = $this->sso->inAppRequest('send-otp', $request->only(['phone', 'type', 'otp_type']));
        $data = $response->json() ?? ['message' => 'Failed to send OTP.'];

        if (! config('app.is_on_local')) {
            unset($data['debug_otp']);
        }

        return response()->json($data, $response->status());
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $response = $this->sso->inAppRequest('verify-otp', $request->only(['phone', 'otp', 'name', 'return_to']));

        return $this->handleInAppAuthResponse($request, $response->status(), $response->json() ?? []);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $response = $this->sso->inAppRequest('forgot-password', $request->only(['email']));

        return response()->json($response->json() ?? ['message' => 'Unable to process request.'], $response->status());
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $email = $request->user()?->email ?: (string) $request->input('email', '');
        $response = $this->sso->inAppRequest('verify-email', [
            'email' => $email,
            'code' => (string) $request->input('code', ''),
            'return_to' => $request->input('return_to'),
        ]);

        return $this->handleInAppAuthResponse($request, $response->status(), $response->json() ?? []);
    }

    public function resendEmailCode(Request $request): JsonResponse
    {
        $email = $request->user()?->email ?: (string) $request->input('email', '');
        $response = $this->sso->inAppRequest('resend-email-code', [
            'email' => $email,
        ]);

        $data = $response->json() ?? ['message' => 'Failed to resend code.'];
        if (! config('app.is_on_local')) {
            unset($data['debug_verification_code']);
        }

        return response()->json($data, $response->status());
    }

    public function verifyPhone(Request $request): JsonResponse
    {
        $phone = $request->user()?->phone ?: (string) $request->input('phone', '');
        $response = $this->sso->inAppRequest('verify-phone', [
            'phone' => $phone,
            'otp' => (string) $request->input('otp', ''),
            'return_to' => $request->input('return_to'),
        ]);

        return $this->handleInAppAuthResponse($request, $response->status(), $response->json() ?? []);
    }

    public function resendPhoneOtp(Request $request): JsonResponse
    {
        $phone = $request->user()?->phone ?: (string) $request->input('phone', '');
        $response = $this->sso->inAppRequest('resend-phone-otp', [
            'phone' => $phone,
        ]);

        $data = $response->json() ?? ['message' => 'Failed to resend OTP.'];
        if (! config('app.is_on_local')) {
            unset($data['debug_otp']);
        }

        return response()->json($data, $response->status());
    }

    public function logout(Request $request): RedirectResponse|SymfonyResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $logoutUrl = $this->sso->buildLogoutUrl(url('/'));

        if ($request->inertia()) {
            return Inertia::location($logoutUrl);
        }

        return redirect()->away($logoutUrl);
    }

    public function webhook(Request $request): JsonResponse
    {
        $timestamp = (int) $request->header('X-SSO-Timestamp', '0');
        $signature = (string) $request->header('X-SSO-Signature', '');

        if (! $this->sso->verifyWebhook($signature, $timestamp, $request->getContent())) {
            return response()->json(['message' => 'Invalid signature.'], 401);
        }

        $event = (string) $request->input('event', '');
        $data = (array) $request->input('data', []);

        if ($event === 'user.updated' && ! empty($data['user']['id'])) {
            User::syncFromXpertBid((array) $data['user']);
        }

        if ($event === 'user.logged_out' && ! empty($data['user_id'])) {
            $localUser = User::query()->where('xpertbid_user_id', (int) $data['user_id'])->first();
            if ($localUser && config('session.driver') === 'database') {
                DB::table(config('session.table', 'sessions'))
                    ->where('user_id', $localUser->id)
                    ->delete();
            }
        }

        return response()->json(['ok' => true]);
    }

    /**
     * @param array<string, mixed> $payload
     */
    protected function handleInAppAuthResponse(Request $request, int $status, array $payload): JsonResponse
    {
        if ($status < 400 && ! empty($payload['requires_verification'])) {
            if (! config('app.is_on_local')) {
                unset($payload['debug_verification_code'], $payload['debug_otp']);
            }

            return response()->json($payload, $status);
        }

        if ($status >= 400 || empty($payload['user']['id'])) {
            return response()->json($payload ?: ['message' => 'Authentication failed.'], $status >= 400 ? $status : 422);
        }

        $user = User::syncFromXpertBid((array) $payload['user']);
        Auth::login($user, true);
        $request->session()->regenerate();
        session(['sso_silent_checked_at' => time()]);

        $result = [
            'message' => $payload['message'] ?? 'Authenticated.',
            'register_via' => $payload['register_via'] ?? null,
            'user' => $user->only([
                'id',
                'xpertbid_user_id',
                'name',
                'email',
                'phone',
                'profile_pic',
                'role',
                'is_corporate_verified',
                'is_verified',
                'verification_type',
            ]),
            'session_bridge_url' => $payload['session_bridge_url'] ?? null,
        ];

        if (config('app.is_on_local')) {
            if (! empty($payload['debug_verification_code'])) {
                $result['debug_verification_code'] = $payload['debug_verification_code'];
            }
            if (! empty($payload['debug_otp'])) {
                $result['debug_otp'] = $payload['debug_otp'];
            }
        }

        return response()->json($result, $status);
    }

    protected function safeLocalUrl(string $url): string
    {
        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);
        $targetHost = parse_url($url, PHP_URL_HOST);

        if ($targetHost === null || $targetHost === $appHost) {
            return $url ?: route('home');
        }

        return route('home');
    }
}

