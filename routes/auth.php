<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\ConfirmablePasswordController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\EmailVerificationPromptController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\VerifyEmailController;
use App\Http\Controllers\VerificationCodeController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('register', [RegisteredUserController::class, 'create'])
        ->name('register');

    Route::post('register', [RegisteredUserController::class, 'store']);

    Route::get('login', [AuthenticatedSessionController::class, 'create'])
        ->name('login');

    Route::post('login', [AuthenticatedSessionController::class, 'store']);

    Route::get('forgot-password', [PasswordResetLinkController::class, 'create'])
        ->name('password.request');

    Route::post('forgot-password', [PasswordResetLinkController::class, 'store'])
        ->name('password.email');

    Route::get('reset-password/{token}', [NewPasswordController::class, 'create'])
        ->name('password.reset');

    Route::post('reset-password', [NewPasswordController::class, 'store'])
        ->name('password.store');

        
    Route::get('auth/google', [App\Http\Controllers\Auth\SocialAuthController::class, 'redirectToGoogle'])->name('auth.google');
    Route::get('auth/google/callback', [App\Http\Controllers\Auth\SocialAuthController::class, 'handleGoogleCallback'])->name('auth.google.callback');
    Route::get('auth/apple', [App\Http\Controllers\Auth\SocialAuthController::class, 'redirectToApple'])->name('auth.apple');
    Route::get('auth/apple/callback', [App\Http\Controllers\Auth\SocialAuthController::class, 'handleAppleCallback'])->name('auth.apple.callback');

    // Phone Auth
    Route::post('/api/auth/send-otp', [App\Http\Controllers\PhoneAuthController::class, 'sendOtp'])->name('auth.phone.send');
    Route::post('/api/auth/verify-otp', [App\Http\Controllers\PhoneAuthController::class, 'verifyOtp'])->name('auth.phone.verify');
    Route::post('/api/auth/validate-reset-otp', [App\Http\Controllers\PhoneAuthController::class, 'validateResetOtp'])->name('auth.phone.validate-reset-otp');
    Route::post('/api/auth/reset-password-phone', [App\Http\Controllers\PhoneAuthController::class, 'resetPassword'])->name('auth.phone.reset-password');
});

// Available to guests AND already-authenticated users (property frontend deep-links).
Route::get('auth/bridge/{token}', App\Http\Controllers\Auth\AuthBridgeController::class)
    ->where('token', '[A-Za-z0-9]+')
    ->name('auth.bridge');

// Main-site session → property Sanctum token handoff.
Route::get('auth/property-handoff', App\Http\Controllers\Auth\PropertyHandoffController::class)
    ->name('auth.property.handoff');

// Property logout → clear main-site session, return to property.
Route::get('auth/property-logout', App\Http\Controllers\Auth\PropertyLogoutController::class)
    ->name('auth.property.logout');

// Credentialed JSON SSO for satellites (no full-page bounce when same-site cookies work).
Route::options('auth/satellite-token', [App\Http\Controllers\Auth\SatelliteTokenController::class, 'options'])
    ->name('auth.satellite.token.options');
Route::get('auth/satellite-token', [App\Http\Controllers\Auth\SatelliteTokenController::class, 'token'])
    ->name('auth.satellite.token');
Route::options('auth/satellite-logout', [App\Http\Controllers\Auth\SatelliteTokenController::class, 'options'])
    ->name('auth.satellite.logout.options');
Route::post('auth/satellite-logout', [App\Http\Controllers\Auth\SatelliteTokenController::class, 'logout'])
    ->name('auth.satellite.logout');

// Cross-domain OAuth2/PKCE SSO endpoints (xpertbuilds.com, etc.)
Route::get('sso/authorize', [App\Http\Controllers\Auth\SsoController::class, 'authorizeClient'])
    ->name('sso.authorize');
Route::options('sso/session-status', [App\Http\Controllers\Auth\SsoController::class, 'sessionStatusOptions'])
    ->name('sso.session-status.options');
Route::get('sso/session-status', [App\Http\Controllers\Auth\SsoController::class, 'sessionStatus'])
    ->name('sso.session-status');
Route::get('sso/logout', [App\Http\Controllers\Auth\SsoController::class, 'logout'])
    ->name('sso.logout');

Route::middleware('auth')->group(function () {
    Route::get('verify-email', EmailVerificationPromptController::class)
        ->name('verification.notice');

    Route::get('verify-email/{id}/{hash}', VerifyEmailController::class)
        ->middleware(['signed', 'throttle:6,1'])
        ->name('verification.verify');

    Route::post('email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('verification.send');

    Route::post('email/verification-code', [VerificationCodeController::class, 'verifyCode'])
        ->middleware('throttle:10,1')
        ->name('verification.code.verify');

    Route::get('confirm-password', [ConfirmablePasswordController::class, 'show'])
        ->name('password.confirm');

    Route::post('confirm-password', [ConfirmablePasswordController::class, 'store']);

    Route::put('password', [PasswordController::class, 'update'])->name('password.update');

    Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])
        ->name('logout');
});
