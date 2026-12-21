<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Controllers\PhoneAuthController;
use App\Models\User;
use App\Support\AuthBridge;
use App\Support\EmailLogRecorder;
use App\Support\EmailVerificationCodeSender;
use App\Support\Sso\SsoSignature;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;

class SsoController extends Controller
{
    public function authorizeClient(Request $request): RedirectResponse
    {
        $clientId = (string) $request->query('client_id', '');
        $redirectUri = (string) $request->query('redirect_uri', '');
        $state = (string) $request->query('state', '');
        $codeChallenge = (string) $request->query('code_challenge', '');
        $codeChallengeMethod = (string) $request->query('code_challenge_method', 'S256');
        $prompt = (string) $request->query('prompt', '');

        $client = $this->resolveClient($clientId);
        if (! $client || ! in_array($redirectUri, $client['redirect_uris'] ?? [], true)) {
            abort(403, 'Invalid SSO client or redirect_uri.');
        }

        if ($state === '' || $codeChallenge === '' || $codeChallengeMethod !== 'S256') {
            return $this->redirectWithError($redirectUri, 'invalid_request', $state);
        }

        if (! Auth::check()) {
            if ($prompt === 'none') {
                return $this->redirectWithError($redirectUri, 'login_required', $state);
            }

            session([
                'sso_authorize' => [
                    'client_id' => $clientId,
                    'redirect_uri' => $redirectUri,
                    'state' => $state,
                    'code_challenge' => $codeChallenge,
                    'code_challenge_method' => $codeChallengeMethod,
                ],
            ]);

            return redirect()->route('home', ['auth' => 'login']);
        }

        $code = Str::random(64);
        Cache::put('sso_code:'.$code, [
            'user_id' => Auth::id(),
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
            'code_challenge' => $codeChallenge,
        ], now()->addSeconds(60));

        $sep = str_contains($redirectUri, '?') ? '&' : '?';

        return redirect()->away($redirectUri.$sep.'code='.urlencode($code).'&state='.urlencode($state));
    }

    public function sessionStatusOptions(Request $request): \Illuminate\Http\Response
    {
        return $this->withSsoCors($request, response('', 204));
    }

    public function sessionStatus(Request $request): JsonResponse
    {
        $clientId = (string) $request->query('client_id', 'xpertbuilds');
        $codeChallenge = (string) $request->query('code_challenge', '');
        $redirectUri = (string) $request->query('redirect_uri', '');
        $client = $this->resolveClient($clientId);

        if (! $client || ! Auth::check() || $codeChallenge === '' || ! in_array($redirectUri, $client['redirect_uris'] ?? [], true)) {
            return $this->withSsoCors($request, response()->json(['authenticated' => false]));
        }

        $code = Str::random(64);
        Cache::put('sso_code:'.$code, [
            'user_id' => Auth::id(),
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
            'code_challenge' => $codeChallenge,
        ], now()->addSeconds(60));

        return $this->withSsoCors($request, response()->json([
            'authenticated' => true,
            'code' => $code,
        ]));
    }

    public function logout(Request $request): RedirectResponse
    {
        $clientId = (string) $request->query('client_id', 'xpertbuilds');
        $redirectTo = (string) $request->query('redirect_to', '');

        $user = Auth::user();
        if ($user) {
            $user->tokens()->delete();
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $client = $this->resolveClient($clientId);
        $allowed = $client['logout_redirect_uris'] ?? [];
        if ($redirectTo !== '' && $this->matchesAllowedBaseUrl($redirectTo, $allowed)) {
            return redirect()->away($redirectTo);
        }

        return redirect('/');
    }

    public function token(Request $request): JsonResponse
    {
        $client = $this->authenticateSignedClient($request);

        $request->validate([
            'client_secret' => ['required', 'string'],
            'code' => ['required', 'string'],
            'redirect_uri' => ['required', 'string'],
            'code_verifier' => ['required', 'string'],
        ]);

        if (! hash_equals((string) ($client['client_secret'] ?? ''), (string) $request->input('client_secret'))) {
            return response()->json(['message' => 'Invalid client credentials.'], 401);
        }

        $cached = Cache::pull('sso_code:'.$request->input('code'));
        if (! is_array($cached)) {
            return response()->json(['message' => 'Authorization code expired or invalid.'], 400);
        }

        if (
            $cached['client_id'] !== ($client['client_id'] ?? '')
            || $cached['redirect_uri'] !== $request->input('redirect_uri')
        ) {
            return response()->json(['message' => 'Authorization code mismatch.'], 400);
        }

        $computedChallenge = rtrim(strtr(base64_encode(hash('sha256', (string) $request->input('code_verifier'), true)), '+/', '-_'), '=');
        if (! hash_equals((string) $cached['code_challenge'], $computedChallenge)) {
            return response()->json(['message' => 'PKCE verification failed.'], 400);
        }

        /** @var User|null $user */
        $user = User::query()->find($cached['user_id']);
        if (! $user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        return response()->json([
            'user' => SsoSignature::userPayload($user),
        ]);
    }

    public function inAppLogin(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
            'return_to' => ['nullable', 'string', 'max:2048'],
        ]);

        $throttleKey = 'sso_login:'.Str::transliterate(Str::lower($request->string('email')).'|'.$request->ip());
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            $message = trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]);

            return response()->json([
                'message' => $message,
                'retry_after' => $seconds,
                'errors' => ['email' => [$message]],
            ], 429);
        }

        $input = trim((string) $request->input('email'));
        $password = (string) $request->input('password');
        $isEmail = filter_var($input, FILTER_VALIDATE_EMAIL) !== false;

        if ($isEmail) {
            $user = User::query()->where('email', $input)->first();
        } else {
            $clean = preg_replace('/\s+/', '', $input) ?: $input;
            $digits = preg_replace('/\D/', '', $clean);
            $localZero = str_starts_with($digits, '92') ? '0'.substr($digits, 2) : null;
            $user = User::query()
                ->where('phone', $clean)
                ->when($digits !== '', fn ($q) => $q->orWhere('phone', $digits)->orWhere('phone', '+'.$digits))
                ->when($localZero !== null, fn ($q) => $q->orWhere('phone', $localZero))
                ->first();
        }

        if (! $user || ! Hash::check($password, (string) $user->password)) {
            RateLimiter::hit($throttleKey);
            throw ValidationException::withMessages([
                'email' => trans('auth.failed'),
            ]);
        }

        RateLimiter::clear($throttleKey);

        if ($isEmail && ! $user->hasVerifiedEmail()) {
            $emailCode = null;
            try {
                $emailCode = EmailVerificationCodeSender::send($user);
            } catch (\Throwable $e) {
                EmailLogRecorder::failed(
                    $user->email,
                    'Your Verification Code',
                    'VerificationCodeMail',
                    $e
                );
            }

            $response = [
                'message' => 'Please verify your email address to continue.',
                'requires_verification' => true,
                'verification_channel' => 'email',
                'email' => $user->email,
            ];

            if (config('app.is_on_local') && $emailCode !== null) {
                $response['debug_verification_code'] = $emailCode;
            }

            return response()->json($response);
        }

        if (! $isEmail && ! $user->is_phone_verified && $user->phone) {
            $otp = (string) random_int(100000, 999999);
            $digits = preg_replace('/\D/', '', $user->phone);
            Cache::put('otp_'.$user->phone, $otp, now()->addMinutes(5));
            if (! empty($digits)) {
                Cache::put('otp_'.$digits, $otp, now()->addMinutes(5));
            }

            $response = [
                'message' => 'Please verify your phone number to continue.',
                'requires_verification' => true,
                'verification_channel' => 'phone',
                'phone' => $user->phone,
            ];

            if (config('app.is_on_local')) {
                $response['debug_otp'] = $otp;
            } else {
                app(\App\Services\MsgpkService::class)->sendOtp($user->phone, $otp, 0);
            }

            return response()->json($response);
        }

        return response()->json([
            'message' => 'Authenticated.',
            'user' => SsoSignature::userPayload($user),
            'session_bridge_url' => AuthBridge::issue($user, $request->input('return_to')),
        ]);
    }

    public function inAppRegister(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $registerVia = (string) $request->input('register_via', 'email');
        if (! in_array($registerVia, ['email', 'phone'], true)) {
            $registerVia = 'email';
        }

        $rules = [
            'register_via' => ['nullable', 'in:email,phone'],
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', Rules\Password::defaults()],
            'return_to' => ['nullable', 'string', 'max:2048'],
        ];

        if ($registerVia === 'email') {
            $rules['email'] = ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class];
            $rules['phone'] = ['nullable', 'string', 'max:25'];
        } else {
            $rules['phone'] = ['required', 'string', 'min:7', 'max:25'];
            $rules['email'] = ['nullable', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class];
        }

        $request->validate($rules);

        $cleanPhone = $request->filled('phone')
            ? preg_replace('/\s+/', '', (string) $request->input('phone'))
            : null;

        if ($cleanPhone !== null && $cleanPhone !== '') {
            if (str_starts_with($cleanPhone, '+92') && ! preg_match('/^\+923\d{9}$/', $cleanPhone)) {
                throw ValidationException::withMessages([
                    'phone' => ['Pakistan phone number must be 10 digits after +92 (e.g. +923001234567).'],
                ]);
            }

            if (str_starts_with($cleanPhone, '+971') && ! preg_match('/^\+9715\d{8}$/', $cleanPhone)) {
                throw ValidationException::withMessages([
                    'phone' => ['UAE phone number must be 9 digits after +971 (e.g. +971501234567).'],
                ]);
            }

            if (! preg_match('/^\+(923\d{9}|9715\d{8})$/', $cleanPhone)) {
                throw ValidationException::withMessages([
                    'phone' => ['Only valid Pakistan (+92) or UAE (+971) phone numbers are supported.'],
                ]);
            }

            $digits = preg_replace('/\D/', '', $cleanPhone);
            $existingPhoneUser = User::query()
                ->where('phone', $cleanPhone)
                ->when($digits !== '', fn ($q) => $q->orWhere('phone', $digits)->orWhere('phone', '+'.$digits))
                ->first();

            if ($existingPhoneUser) {
                throw ValidationException::withMessages([
                    'phone' => ['The phone number has already been taken.'],
                ]);
            }
        }

        $user = User::create([
            'name' => $request->input('name'),
            'email' => $request->filled('email') ? $request->input('email') : null,
            'phone' => $cleanPhone,
            'password' => Hash::make((string) $request->input('password')),
            'role' => 'User',
            'signup_source' => 'xpertbuilds',
        ]);

        $response = [
            'message' => 'Account created. Please verify your '.($registerVia === 'phone' ? 'phone number' : 'email address').' to continue.',
            'requires_verification' => true,
            'verification_channel' => $registerVia,
            'register_via' => $registerVia,
            'email' => $user->email,
            'phone' => $user->phone,
        ];

        if ($registerVia === 'email' && $user->email) {
            $emailCode = null;
            try {
                $emailCode = EmailVerificationCodeSender::send($user);
            } catch (\Throwable $e) {
                EmailLogRecorder::failed(
                    $user->email,
                    'Your Verification Code',
                    'VerificationCodeMail',
                    $e
                );
            }

            if (config('app.is_on_local') && $emailCode !== null) {
                $response['debug_verification_code'] = $emailCode;
            }
        } elseif ($registerVia === 'phone' && $user->phone) {
            $otp = (string) random_int(100000, 999999);
            $digits = preg_replace('/\D/', '', $user->phone);
            Cache::put('otp_'.$user->phone, $otp, now()->addMinutes(5));
            if (! empty($digits)) {
                Cache::put('otp_'.$digits, $otp, now()->addMinutes(5));
            }

            if (config('app.is_on_local')) {
                $response['debug_otp'] = $otp;
            } else {
                app(\App\Services\MsgpkService::class)->sendOtp($user->phone, $otp, 0);
            }
        }

        return response()->json($response, 201);
    }

    public function inAppSendOtp(Request $request)
    {
        $this->authenticateSignedClient($request);

        return app(PhoneAuthController::class)->sendOtp($request);
    }

    public function inAppVerifyOtp(Request $request)
    {
        $this->authenticateSignedClient($request);

        $response = app(PhoneAuthController::class)->verifyOtp($request);
        $payload = $response->getData(true);

        if ($response->getStatusCode() >= 400) {
            return $response;
        }

        $user = isset($payload['user']['id'])
            ? User::query()->find($payload['user']['id'])
            : null;

        if (! $user) {
            return response()->json(['message' => 'Unable to complete login.'], 500);
        }

        return response()->json([
            'message' => $payload['message'] ?? 'OTP verified successfully.',
            'user' => SsoSignature::userPayload($user),
            'session_bridge_url' => AuthBridge::issue($user, $request->input('return_to')),
        ]);
    }

    public function inAppForgotPassword(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $request->validate([
            'email' => ['required', 'email'],
        ]);

        $status = Password::sendResetLink($request->only('email'));

        if ($status !== Password::RESET_LINK_SENT) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json([
            'message' => __($status),
        ]);
    }

    public function inAppVerifyEmail(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'code' => ['required', 'string'],
        ]);

        $verificationCode = \App\Models\VerificationCode::where('email', $request->input('email'))
            ->where('code', $request->input('code'))
            ->first();

        if (! $verificationCode) {
            return response()->json(['message' => 'Invalid verification code.'], 422);
        }

        if ($verificationCode->isExpired()) {
            return response()->json(['message' => 'Verification code has expired.'], 422);
        }

        /** @var User $user */
        $user = User::query()->where('email', $request->input('email'))->firstOrFail();
        if (! $user->hasVerifiedEmail()) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }
        $verificationCode->delete();

        $freshUser = $user->fresh();

        return response()->json([
            'message' => 'Email verified successfully.',
            'user' => SsoSignature::userPayload($freshUser),
            'session_bridge_url' => AuthBridge::issue($freshUser, $request->input('return_to')),
        ]);
    }

    public function inAppResendEmailCode(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
        ]);

        /** @var User $user */
        $user = User::query()->where('email', $request->input('email'))->firstOrFail();
        $emailCode = EmailVerificationCodeSender::send($user);

        $response = ['message' => 'Verification code sent to your email.'];
        if (config('app.is_on_local') && $emailCode !== null) {
            $response['debug_verification_code'] = $emailCode;
        }

        return response()->json($response);
    }

    public function inAppVerifyPhone(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $request->validate([
            'phone' => ['required', 'string', 'min:7', 'max:25'],
            'otp' => ['required', 'string'],
        ]);

        $clean = preg_replace('/\s+/', '', (string) $request->input('phone'));
        $digits = preg_replace('/\D/', '', $clean);
        $otp = (string) $request->input('otp');

        $cachedOtp = Cache::get('otp_'.$clean) ?? ($digits !== '' ? Cache::get('otp_'.$digits) : null);
        if (! $cachedOtp || (string) $cachedOtp !== $otp) {
            return response()->json(['message' => 'Invalid or expired OTP.'], 422);
        }

        $user = User::query()
            ->where('phone', $clean)
            ->when($digits !== '', fn ($q) => $q->orWhere('phone', $digits)->orWhere('phone', '+'.$digits))
            ->first();

        if (! $user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $user->forceFill(['is_phone_verified' => true])->save();
        Cache::forget('otp_'.$clean);
        if ($digits !== '') {
            Cache::forget('otp_'.$digits);
        }

        $freshUser = $user->fresh();

        return response()->json([
            'message' => 'Phone number verified successfully.',
            'user' => SsoSignature::userPayload($freshUser),
            'session_bridge_url' => AuthBridge::issue($freshUser, $request->input('return_to')),
        ]);
    }

    public function inAppResendPhoneOtp(Request $request): JsonResponse
    {
        $this->authenticateSignedClient($request);

        $request->validate([
            'phone' => ['required', 'string', 'min:7', 'max:25'],
        ]);

        $clean = preg_replace('/\s+/', '', (string) $request->input('phone'));
        $digits = preg_replace('/\D/', '', $clean);

        $otp = (string) random_int(100000, 999999);
        Cache::put('otp_'.$clean, $otp, now()->addMinutes(5));
        if ($digits !== '') {
            Cache::put('otp_'.$digits, $otp, now()->addMinutes(5));
        }

        if (config('app.is_on_local')) {
            return response()->json([
                'message' => 'OTP generated (local mode).',
                'debug_otp' => $otp,
            ]);
        }

        if (! app(\App\Services\MsgpkService::class)->sendOtp($clean, $otp, 0)) {
            return response()->json(['message' => 'Failed to send OTP.'], 500);
        }

        return response()->json(['message' => 'OTP sent to your phone number.']);
    }

    /**
     * @return array<string, mixed>|null
     */
    protected function resolveClient(string $clientId): ?array
    {
        if ($clientId === '') {
            return null;
        }

        $client = config('sso.clients.'.$clientId);

        return is_array($client) ? $client : null;
    }

    /**
     * @return array<string, mixed>
     */
    protected function authenticateSignedClient(Request $request): array
    {
        $clientId = (string) $request->header('X-SSO-Client', '');
        $timestamp = (int) $request->header('X-SSO-Timestamp', '0');
        $signature = (string) $request->header('X-SSO-Signature', '');

        $client = $this->resolveClient($clientId);
        $secret = (string) ($client['hmac_secret'] ?? '');

        if (! $client || ! SsoSignature::verify($signature, $timestamp, $request->getContent(), $secret)) {
            abort(401, 'Invalid SSO client signature.');
        }

        return $client;
    }

    protected function withSsoCors(Request $request, \Symfony\Component\HttpFoundation\Response $response)
    {
        $origin = rtrim((string) $request->header('Origin', ''), '/');
        $allowed = [
            'http://127.0.0.1:8001',
            'http://localhost:8001',
            'https://xpertbuilds.com',
            'https://www.xpertbuilds.com',
        ];

        if ($origin !== '' && in_array($origin, $allowed, true)) {
            $response->headers->set('Access-Control-Allow-Origin', $origin);
            $response->headers->set('Access-Control-Allow-Credentials', 'true');
            $response->headers->set('Access-Control-Allow-Methods', 'GET, OPTIONS');
            $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Accept');
            $response->headers->set('Vary', 'Origin');
        }

        return $response;
    }

    protected function redirectWithError(string $redirectUri, string $error, string $state): RedirectResponse
    {
        $sep = str_contains($redirectUri, '?') ? '&' : '?';

        return redirect()->away($redirectUri.$sep.'error='.urlencode($error).'&state='.urlencode($state));
    }

    /**
     * @param array<int, string> $allowedBases
     */
    protected function matchesAllowedBaseUrl(string $url, array $allowedBases): bool
    {
        foreach ($allowedBases as $base) {
            $base = rtrim($base, '/');
            if ($base !== '' && ($url === $base || str_starts_with($url, $base.'/'))) {
                return true;
            }
        }

        return false;
    }
}

